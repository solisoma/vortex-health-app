import sys
import os
import uvicorn
from datetime import datetime
from typing import List, Optional, Dict, Any

from fastapi import FastAPI, HTTPException, Depends, File, UploadFile, Form
from fastapi.responses import StreamingResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sqlalchemy.orm import Session

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from db.session import SessionLocal, init_db

# Import Services
from api.services.document_service import DocumentService
from api.services.research_service import ResearchService
from api.services.diagnosis_service import DiagnosisService
from api.services.cohort_service import CohortService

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

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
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

class QueryRequest(BaseModel):
    query: str
    document_ids: List[str]

class DiagnoseRequest(BaseModel):
    patient_name: str
    symptoms: str
    image_base64: Optional[str] = None
    document_ids: Optional[List[str]] = []

class CreateCohortRequest(BaseModel):
    name: str
    description: Optional[str] = None
    research_session_id: int
    filter_criteria: Dict[str, Any]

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
    created_at: datetime

# ── Endpoints (Controllers) ───────────────────────────────────────────────────

@app.get("/", tags=["Health"])
def health_check():
    return {"status": "Vortex Health API is running."}

@app.get("/documents", response_model=List[DocumentSummary], tags=["Documents"])
def list_documents(db: Session = Depends(get_db)):
    rows = DocumentService.list_documents(db)
    return [
        DocumentSummary(document_id=row.document_id, file_name=row.file_name, created_at=row.created_at)
        for row in rows
    ]

@app.post("/ingest", tags=["Documents"])
def ingest_document(document_id: str = Form(...), file: UploadFile = File(...)):
    """
    Ingests a document (PDF, DOCX, TXT) with real-time progress streaming.
    Returns a stream of SSE events:
    - type: 'progress' (Current status)
    - type: 'result' (Final confirmation)
    """
    try:
        return StreamingResponse(
            DocumentService.ingest_document(document_id, file),
            media_type="text/event-stream"
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/query", tags=["Research"])
def query_documents(request: QueryRequest, db: Session = Depends(get_db)):
    """
    Runs the agentic RAG pipeline. Returns a stream of SSE events:
    - type: 'thought' (AI reasoning)
    - type: 'action' (Tool usage)
    - type: 'result' (Final ResearchResponse)
    """
    try:
        return StreamingResponse(
            ResearchService.run_query(db, request.query, request.document_ids),
            media_type="text/event-stream"
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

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
        research_session_id=cohort.research_session_id, created_at=cohort.created_at
    )

@app.get("/cohorts", response_model=List[CohortSummary], tags=["Cohorts"])
def list_cohorts(db: Session = Depends(get_db)):
    rows = CohortService.list_cohorts(db)
    return [
        CohortSummary(
            id=r.id, name=r.name, description=r.description, 
            research_session_id=r.research_session_id, created_at=r.created_at
        ) for r in rows
    ]

@app.get("/cohorts/{cohort_id}/data", tags=["Cohorts"])
def get_cohort_data(cohort_id: int, db: Session = Depends(get_db)):
    rows = CohortService.get_cohort_data(db, cohort_id)
    if rows is None:
        raise HTTPException(status_code=404, detail="Cohort not found")
    return [{"id": r.id, "label": r.label, "data": r.data} for r in rows]

@app.get("/history/research", response_model=List[ResearchHistoryItem], tags=["History"])
def get_research_history(db: Session = Depends(get_db)):
    rows = ResearchService.get_history(db)
    return [
        ResearchHistoryItem(id=r.id, query_text=r.query_text, document_ids=r.document_ids, created_at=r.created_at)
        for r in rows
    ]

@app.delete("/research/{session_id}", tags=["History"])
def delete_research_session(session_id: int, db: Session = Depends(get_db)):
    if ResearchService.delete_session(db, session_id):
        return {"message": "Session deleted"}
    raise HTTPException(status_code=404, detail="Session not found")

@app.get("/history/diagnosis", response_model=List[DiagnosisHistoryItem], tags=["History"])
def get_diagnosis_history(db: Session = Depends(get_db)):
    rows = DiagnosisService.get_history(db)
    return [
        DiagnosisHistoryItem(id=r.id, patient_name=r.patient_name, created_at=r.created_at)
        for r in rows
    ]

@app.delete("/diagnosis/{session_id}", tags=["History"])
def delete_diagnosis_session(session_id: int, db: Session = Depends(get_db)):
    if DiagnosisService.delete_session(db, session_id):
        return {"message": "Diagnosis deleted"}
    raise HTTPException(status_code=404, detail="Diagnosis not found")

if __name__ == "__main__":
    uvicorn.run("api.main:app", host="0.0.0.0", port=8000, reload=True)
