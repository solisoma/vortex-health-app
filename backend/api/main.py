import sys
import os
import threading
import uvicorn
from datetime import datetime
from typing import List, Optional, Dict, Any

from fastapi import FastAPI, HTTPException, Depends, File, UploadFile, Form
from fastapi.responses import StreamingResponse, FileResponse, Response
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sqlalchemy.orm import Session

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from db.session import SessionLocal, init_db
from db.models import User

# Import Services
from api.services.document_service import DocumentService
from api.services.research_service import ResearchService
from api.services.diagnosis_service import DiagnosisService
from api.services.cohort_service import CohortService
from api.services.auth_service import AuthService

# Ensure all tables exist
init_db()

# ── App ────────────────────────────────────────────────────────────────────────

app = FastAPI(
    title="Vortex Health Intelligence API",
    description=(
        "An advanced agentic platform for medical research and clinical diagnosis. "
        "Features real-time RAPTOR tree traversal streaming (SSE), longitudinal patient history analysis, "
        "and dynamic medical cohort building via SQL-level JSON filtering."
    ),
    version="1.0.0",
    contact={
        "name": "Vortex Health Dev Team",
        "url": "http://localhost:3000",
    },
)

_allowed_origins = [o.strip() for o in os.getenv("ALLOWED_ORIGINS", "http://localhost:3000").split(",")]

app.add_middleware(
    CORSMiddleware,
    allow_origins=_allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Dependency ─────────────────────────────────────────────────────────────────

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# ── Request / Response models ──────────────────────────────────────────────────

class IngestRequest(BaseModel):
    document_id: str
    file_path: str

class IngestResponse(BaseModel):
    document_id: str
    message: str

# Registries for cancellable background tasks
_active_analyses: Dict[str, threading.Event] = {}
_analyses_lock = threading.Lock()

_active_ingests: Dict[str, threading.Event] = {}
_ingests_lock = threading.Lock()

class QueryRequest(BaseModel):
    query: str
    document_ids: List[str]
    task_id: Optional[str] = None

class DiagnoseRequest(BaseModel):
    patient_name: str
    symptoms: str
    image_base64: Optional[str] = None
    document_ids: Optional[List[str]] = []

class CreateCohortRequest(BaseModel):
    name: str
    description: Optional[str] = None
    research_session_id: int
    filter_criteria: Any = []

class UpdateCohortRequest(BaseModel):
    name: str
    filter_criteria: Any = []

class PreviewCohortRequest(BaseModel):
    research_session_id: int
    filter_criteria: Any = []
    exclusion_criteria: Any = []
    filter_mode: str = "AND"
    exclusion_mode: str = "AND"

class DocumentSummary(BaseModel):
    document_id: str
    file_name: Optional[str]
    created_at: datetime

class ResearchHistoryItem(BaseModel):
    id: int
    query_text: str
    document_ids: List[str]
    created_at: datetime

class DiagnosisHistoryItem(BaseModel):
    id: int
    patient_name: str
    created_at: datetime

class CohortSummary(BaseModel):
    id: int
    name: str
    description: Optional[str]
    research_session_id: int
    filter_criteria: Any = {}
    created_at: datetime

class RegisterRequest(BaseModel):
    name: str
    email: str
    password: str
    role: str  # doctor | researcher | both

class LoginRequest(BaseModel):
    email: str
    password: str

class UserOut(BaseModel):
    id: int
    name: str
    email: str
    role: str

# ── Endpoints (Controllers) ───────────────────────────────────────────────────

@app.get("/", tags=["Health"])
def health_check():
    return {"status": "Vortex Health API is running."}

@app.post("/auth/register", response_model=UserOut, tags=["Auth"])
def register(request: RegisterRequest, db: Session = Depends(get_db)):
    user = AuthService.register(db, request.name, request.email, request.password, request.role)
    return UserOut(id=user.id, name=user.name, email=user.email, role=user.role)

@app.post("/auth/login", response_model=UserOut, tags=["Auth"])
def login(request: LoginRequest, db: Session = Depends(get_db)):
    user = AuthService.login(db, request.email, request.password)
    return UserOut(id=user.id, name=user.name, email=user.email, role=user.role)

@app.get("/documents", response_model=List[DocumentSummary], tags=["Documents"])
def list_documents(db: Session = Depends(get_db)):
    rows = DocumentService.list_documents(db)
    return [
        DocumentSummary(document_id=row.document_id, file_name=row.file_name, created_at=row.created_at)
        for row in rows
    ]

@app.get("/documents/{document_id}/content", tags=["Documents"])
def get_document_content(document_id: str, page: int = None, db: Session = Depends(get_db)):
    """Returns extracted plain text from the document. Pass ?page=N to get only that page's chunks."""
    text = DocumentService.get_document_text(db, document_id, page=page)
    if text is None:
        raise HTTPException(status_code=404, detail="Document not found")
    return {"content": text}

@app.get("/documents/{document_id}/raw", tags=["Documents"])
def get_document_raw(document_id: str, db: Session = Depends(get_db)):
    """Returns the original uploaded file for download."""
    file_path = DocumentService.get_document_file_path(db, document_id)
    if file_path is None:
        raise HTTPException(status_code=404, detail="Document not found")
    return FileResponse(file_path)

@app.get("/documents/{document_id}/metadata", tags=["Documents"])
def get_document_metadata(document_id: str, db: Session = Depends(get_db)):
    meta = DocumentService.get_document_metadata(db, document_id)
    if meta is None:
        raise HTTPException(status_code=404, detail="Document not found")
    return meta

@app.post("/ingest", tags=["Documents"])
def ingest_document(
    document_id: str = Form(...),
    n_value: int = Form(..., description="The maximum number of children per node during RAPTOR tree clustering"),
    file: UploadFile = File(...),
    task_id: str = Form(default=""),
):
    """
    Ingests a document (PDF, DOCX, TXT) with real-time progress streaming.
    Returns a stream of SSE events:
    - type: 'progress' (Current status)
    - type: 'result' (Final confirmation)
    - type: 'cancelled' (If the task was cancelled)
    """
    cancel_event = threading.Event()
    if task_id:
        with _ingests_lock:
            _active_ingests[task_id] = cancel_event

    def stream_and_cleanup():
        try:
            yield from DocumentService.ingest_document(document_id, n_value, file, cancel_event=cancel_event)
        finally:
            if task_id:
                with _ingests_lock:
                    _active_ingests.pop(task_id, None)

    try:
        return StreamingResponse(stream_and_cleanup(), media_type="text/event-stream")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/ingest/cancel/{task_id}", tags=["Documents"])
def cancel_ingest(task_id: str):
    """Signals a running ingestion to stop at its next checkpoint."""
    with _ingests_lock:
        event = _active_ingests.get(task_id)
    if event:
        event.set()
        return {"cancelled": True}
    return {"cancelled": False}

@app.post("/query", tags=["Research"])
def query_documents(request: QueryRequest, db: Session = Depends(get_db)):
    """
    Runs the agentic RAG pipeline. Returns a stream of SSE events:
    - type: 'thought' (AI reasoning)
    - type: 'action' (Tool usage)
    - type: 'result' (Final ResearchResponse)
    """
    task_id = request.task_id or ""
    cancel_event = threading.Event()
    if task_id:
        with _analyses_lock:
            _active_analyses[task_id] = cancel_event

    def stream_and_cleanup():
        try:
            yield from ResearchService.run_query(db, request.query, request.document_ids, cancel_event=cancel_event)
        finally:
            if task_id:
                with _analyses_lock:
                    _active_analyses.pop(task_id, None)

    try:
        return StreamingResponse(stream_and_cleanup(), media_type="text/event-stream")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/query/cancel/{task_id}", tags=["Research"])
def cancel_query(task_id: str):
    """Signals a running analysis to stop at its next checkpoint."""
    with _analyses_lock:
        event = _active_analyses.get(task_id)
    if event:
        event.set()
        return {"cancelled": True}
    return {"cancelled": False}

@app.post("/diagnose", tags=["Diagnosis"])
def diagnose(request: DiagnoseRequest, db: Session = Depends(get_db)):
    """
    Runs the agentic Diagnosis pipeline. Returns a stream of SSE events:
    - type: 'thought' (AI reasoning)
    - type: 'action' (Tool usage)
    - type: 'result' (Final DiagnosisResponse)
    """
    try:
        return StreamingResponse(
            DiagnosisService.run_diagnosis(
                db, request.patient_name, request.symptoms, request.image_base64, request.document_ids
            ),
            media_type="text/event-stream"
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/cohorts", response_model=CohortSummary, tags=["Cohorts"])
def create_cohort(request: CreateCohortRequest, db: Session = Depends(get_db)):
    cohort = CohortService.create_cohort(
        db, request.name, request.description, request.research_session_id, request.filter_criteria
    )
    return CohortSummary(
        id=cohort.id, name=cohort.name, description=cohort.description,
        research_session_id=cohort.research_session_id,
        filter_criteria=cohort.filter_criteria or {},
        created_at=cohort.created_at
    )

@app.put("/cohorts/{cohort_id}", response_model=CohortSummary, tags=["Cohorts"])
def update_cohort(cohort_id: int, request: UpdateCohortRequest, db: Session = Depends(get_db)):
    cohort = CohortService.update_cohort(db, cohort_id, request.name, request.filter_criteria)
    if not cohort:
        raise HTTPException(status_code=404, detail="Cohort not found")
    return CohortSummary(
        id=cohort.id, name=cohort.name, description=cohort.description,
        research_session_id=cohort.research_session_id,
        filter_criteria=cohort.filter_criteria or {},
        created_at=cohort.created_at
    )

@app.post("/cohorts/preview", tags=["Cohorts"])
def preview_cohort(request: PreviewCohortRequest, db: Session = Depends(get_db)):
    return CohortService.preview_cohort(
        db,
        request.research_session_id,
        request.filter_criteria,
        request.exclusion_criteria,
        request.filter_mode,
        request.exclusion_mode,
    )

@app.get("/cohorts", response_model=List[CohortSummary], tags=["Cohorts"])
def list_cohorts(db: Session = Depends(get_db)):
    rows = CohortService.list_cohorts(db)
    return [
        CohortSummary(
            id=r.id, name=r.name, description=r.description,
            research_session_id=r.research_session_id,
            filter_criteria=r.filter_criteria or {},
            created_at=r.created_at
        ) for r in rows
    ]

@app.delete("/cohorts/{cohort_id}", tags=["Cohorts"])
def delete_cohort(cohort_id: int, db: Session = Depends(get_db)):
    if CohortService.delete_cohort(db, cohort_id):
        return {"message": "Cohort deleted"}
    raise HTTPException(status_code=404, detail="Cohort not found")

@app.get("/cohorts/{cohort_id}/summary", tags=["Cohorts"])
def get_cohort_summary(cohort_id: int, db: Session = Depends(get_db)):
    summary = CohortService.get_cohort_summary(db, cohort_id)
    if summary is None:
        raise HTTPException(status_code=404, detail="Cohort not found")
    return summary

@app.get("/cohorts/{cohort_id}/data", tags=["Cohorts"])
def get_cohort_data(cohort_id: int, page: int = 1, size: int = 50, db: Session = Depends(get_db)):
    data = CohortService.get_cohort_data(db, cohort_id, page, size)
    if data is None:
        raise HTTPException(status_code=404, detail="Cohort not found")
    return data

@app.get("/cohorts/{cohort_id}/export", tags=["Cohorts"])
def export_cohort(cohort_id: int, format: str = "csv", db: Session = Depends(get_db)):
    if format != "csv":
        raise HTTPException(status_code=400, detail="Only csv format is supported currently")
    
    csv_data = CohortService.export_cohort(db, cohort_id, format)
    if csv_data is None:
        raise HTTPException(status_code=404, detail="Cohort not found")
        
    return Response(
        content=csv_data, 
        media_type="text/csv", 
        headers={"Content-Disposition": f"attachment; filename=cohort_{cohort_id}.csv"}
    )

@app.get("/history/research", response_model=List[ResearchHistoryItem], tags=["History"])
def get_research_history(db: Session = Depends(get_db)):
    rows = ResearchService.get_history(db)
    return [
        ResearchHistoryItem(id=r.id, query_text=r.query_text, document_ids=r.document_ids, created_at=r.created_at)
        for r in rows
    ]

@app.get("/research/{session_id}", tags=["History"])
def get_research_session(session_id: int, db: Session = Depends(get_db)):
    session = ResearchService.get_session(db, session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    return {
        "id": session.id,
        "query_text": session.query_text,
        "document_ids": session.document_ids,
        "result_data": session.result_data,
        "created_at": session.created_at
    }

@app.get("/research/{session_id}/findings", tags=["History"])
def get_research_findings(session_id: int, page: int = 1, size: int = 20, page_size: Optional[int] = None, db: Session = Depends(get_db)):
    return ResearchService.get_findings_paginated(db, session_id, page, page_size or size)

@app.get("/research/{session_id}/schema", tags=["History"])
def get_research_schema(session_id: int, db: Session = Depends(get_db)):
    return ResearchService.get_schema(db, session_id)

@app.delete("/research/{session_id}", tags=["History"])
def delete_research_session(session_id: int, db: Session = Depends(get_db)):
    if ResearchService.delete_session(db, session_id):
        return {"message": "Session deleted"}
    raise HTTPException(status_code=404, detail="Session not found")

@app.get("/history/diagnosis", response_model=List[DiagnosisHistoryItem], tags=["History"])
def get_diagnosis_history(db: Session = Depends(get_db)):
    rows = DiagnosisService.get_history(db)
    return [
        DiagnosisHistoryItem(id=r.id, patient_name=r.patient.name, created_at=r.created_at)
        for r in rows
    ]

@app.get("/history/diagnosis/patients", tags=["History"])
def get_diagnosis_patient_names(db: Session = Depends(get_db)):
    return DiagnosisService.get_patient_names(db)

@app.get("/history/diagnosis/patients/{patient_name}", tags=["History"])
def get_diagnosis_patient_records(patient_name: str, db: Session = Depends(get_db)):
    rows = DiagnosisService.get_patient_records(db, patient_name)
    return [
        {
            "id": r.id,
            "patient_name": r.patient.name,
            "created_at": r.created_at,
            "result_data": r.result_data
        } for r in rows
    ]

@app.get("/diagnosis/{session_id}", tags=["History"])
def get_diagnosis_session(session_id: int, db: Session = Depends(get_db)):
    session = DiagnosisService.get_session(db, session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Diagnosis not found")
    return {
        "id": session.id,
        "patient_name": session.patient.name,
        "symptoms_text": session.symptoms_text,
        "image_base64": session.image_base64,
        "document_ids": session.document_ids,
        "result_data": session.result_data,
        "created_at": session.created_at
    }

@app.delete("/diagnosis/{session_id}", tags=["History"])
def delete_diagnosis_session(session_id: int, db: Session = Depends(get_db)):
    if DiagnosisService.delete_session(db, session_id):
        return {"message": "Diagnosis deleted"}
    raise HTTPException(status_code=404, detail="Diagnosis not found")

if __name__ == "__main__":
    uvicorn.run("api.main:app", host="0.0.0.0", port=8000, reload=True)