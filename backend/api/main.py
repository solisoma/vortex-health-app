import sys
import os
import uvicorn
from datetime import datetime
from typing import List, Optional, Dict, Any

from fastapi import FastAPI, HTTPException, Depends, File, UploadFile, Form, Query
from fastapi.responses import StreamingResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sqlalchemy.orm import Session

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from db.session import SessionLocal, init_db
from db.models import DocumentTree
from pipeline.utils.storage.storage_manager import StorageManager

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

class ResearchRequest(BaseModel):
    query: Optional[str] = None
    custom_query: Optional[str] = None
    search_type: str = "deep_research"
    interval: Optional[str] = "last_month"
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

class CohortPreviewRequest(BaseModel):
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

@app.get("/documents/{document_id}/metadata", tags=["Documents"])
def get_document_metadata(document_id: str, db: Session = Depends(get_db)):
    """
    Metadata for a stored document: page estimate, chunk count, timestamps.
    Used by Citation Viewer document preview toolbar.
    """
    doc = db.query(DocumentTree).filter(DocumentTree.document_id == document_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    chunks = (doc.tree_data or {}).get("chunks", [])
    return {
        "document_id": doc.document_id,
        "file_name": doc.file_name,
        "estimated_pages": max(1, len(chunks) // 3) if chunks else 1,
        "total_chunks": len(chunks),
        "created_at": doc.created_at.isoformat() if doc.created_at else None,
        "updated_at": doc.updated_at.isoformat() if doc.updated_at else None,
    }

@app.get("/documents/{document_id}/content", tags=["Documents"])
def get_document_content(document_id: str, db: Session = Depends(get_db)):
    """Reconstructed full text from the tree data."""
    tree = StorageManager.load_document_tree(document_id)
    if not tree:
        raise HTTPException(status_code=404, detail="Document not found")
    
    # Simple recursive text joining
    def _join(node):
        text = node.get("content") or node.get("summary", "")
        for child in node.get("children", []):
            text += "\n\n" + _join(child)
        return text
    
    return {"document_id": document_id, "content": _join(tree)}

@app.get("/documents/{document_id}/raw", tags=["Documents"])
def get_document_raw(document_id: str, db: Session = Depends(get_db)):
    """Serve the original file (PDF/Docx) stream."""
    doc = db.query(DocumentTree).filter(DocumentTree.document_id == document_id).first()
    if not doc or not doc.file_path or not os.path.exists(doc.file_path):
        raise HTTPException(status_code=404, detail="Original file not found")
    return StreamingResponse(
        open(doc.file_path, "rb"),
        media_type="application/octet-stream",
        headers={"Content-Disposition": f"inline; filename={doc.file_name}"}
    )

@app.post("/documents/ingest", tags=["Documents"])
def ingest_document_alias(
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    """
    Alias for /ingest used by the frontend upload flow.
    Accepts a file upload and returns {document_id, file_name, status}.
    """
    import uuid
    import shutil
    import time

    document_id = str(uuid.uuid4())
    raw_filename = file.filename or ""
    filename = os.path.basename(raw_filename) or f"upload_{int(time.time())}.dat"

    current_dir = os.path.dirname(os.path.abspath(__file__))
    backend_dir = os.path.dirname(os.path.dirname(current_dir))
    storage_dir = os.path.join(backend_dir, "storage")
    os.makedirs(storage_dir, exist_ok=True)
    perm_path = os.path.join(storage_dir, filename)

    with open(perm_path, "wb") as buf:
        shutil.copyfileobj(file.file, buf)

    try:
        from pipeline.ingestor import Ingestor
        from pipeline.utils.core.helper_fns import serialize_branch

        gen = Ingestor.process_file(document_id=document_id, file_path=perm_path)
        master_branch = None
        while True:
            try:
                next(gen)
            except StopIteration as e:
                master_branch = e.value
                break

        if master_branch:
            StorageManager.save_document_tree(
                document_id=document_id,
                tree_data=serialize_branch(master_branch),
                file_name=filename,
                file_path=perm_path
            )
    except Exception as e:
        if os.path.exists(perm_path):
            os.remove(perm_path)
        raise HTTPException(status_code=500, detail=str(e))

    return {"document_id": document_id, "file_name": filename, "status": "ingested"}

@app.get("/documents/{document_id}/view", tags=["Documents"])
def view_document(document_id: str, db: Session = Depends(get_db)):
    """
    Serves the document or a viewer page.
    """
    from fastapi.responses import HTMLResponse
    return HTMLResponse(content=f"<html><body style='font-family: sans-serif; padding: 2rem;'><h1>Vortex Health — Document Viewer</h1><p>Document ID: {document_id}</p><hr/><p>This would typically render the original PDF file for medical review.</p></body></html>")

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

@app.post("/research", tags=["Research"])
def research_documents(request: ResearchRequest, db: Session = Depends(get_db)):
    """
    Runs the agentic RAG pipeline. Returns a stream of SSE events:
    - type: 'status' (AI reasoning/logs)
    - type: 'data' (Final ResearchResponse)
    - type: 'done' (Completion signal)
    """
    query = request.custom_query or request.query
    if not query:
        raise HTTPException(status_code=400, detail="Query is required")
        
    try:
        return StreamingResponse(
            ResearchService.run_query(db, query, request.document_ids),
            media_type="text/event-stream"
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/research/{session_id}", tags=["Research"])
def get_research_session(session_id: int, db: Session = Depends(get_db)):
    session = ResearchService.get_session(db, session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    return session

@app.get("/research/{session_id}/findings", tags=["Research"])
def get_research_findings(
    session_id: int,
    page: int = 1,
    page_size: int = 1,
    db: Session = Depends(get_db)
):
    """Paginated finding + citation for carousel navigation (page_size=1 per finding)."""
    result = ResearchService.get_findings(db, session_id, page=page, page_size=page_size)
    if result is None:
        raise HTTPException(status_code=404, detail="Session not found")
    return result

@app.get("/research/{session_id}/schema", tags=["Research"])
def get_research_schema(session_id: int, db: Session = Depends(get_db)):
    """Available field keys for Cohort Builder filter dropdowns."""
    result = ResearchService.get_schema(db, session_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Session not found")
    return result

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

@app.post("/cohorts/preview", tags=["Cohorts"])
def preview_cohort(request: CohortPreviewRequest, db: Session = Depends(get_db)):
    """
    Preview result count + sample rows for given filters WITHOUT saving.
    Used by Cohort Builder to show live match count.
    """
    rows = CohortService.apply_filters(db, request.research_session_id, request.filter_criteria)
    sample = rows[:5]
    
    # Calculate quick summary for preview
    total = len(rows)
    male = sum(1 for r in rows if str((r.data or {}).get("gender", "")).lower() == "male")
    female = sum(1 for r in rows if str((r.data or {}).get("gender", "")).lower() == "female")
    
    ages = []
    age_buckets = {"18-30": 0, "31-45": 0, "46-60": 0, "60+": 0}
    for r in rows:
        try:
            a = (r.data or {}).get("age")
            if a:
                age = int(a)
                ages.append(age)
                if age <= 30: age_buckets["18-30"] += 1
                elif age <= 45: age_buckets["31-45"] += 1
                elif age <= 60: age_buckets["46-60"] += 1
                else: age_buckets["60+"] += 1
        except: pass

    avg_age = round(sum(ages) / len(ages), 1) if ages else 0
    
    def pct(n):
        return round((n / total) * 100, 1) if total else 0

    return {
        "total_matches": total,
        "sample": [{"id": r.id, "label": r.label, "data": r.data} for r in sample],
        "summary": {
            "gender": {
                "male": male,
                "male_pct": pct(male),
                "female": female,
                "female_pct": pct(female),
            },
            "avg_age": avg_age,
            "age_distribution": {
                k: {"count": v, "pct": pct(v)} for k, v in age_buckets.items()
            }
        }
    }

@app.get("/cohorts", response_model=List[CohortSummary], tags=["Cohorts"])
def list_cohorts(db: Session = Depends(get_db)):
    rows = CohortService.list_cohorts(db)
    return [
        CohortSummary(
            id=r.id, name=r.name, description=r.description, 
            research_session_id=r.research_session_id, created_at=r.created_at
        ) for r in rows
    ]

@app.get("/cohorts/{cohort_id}/summary", tags=["Cohorts"])
def get_cohort_agg_summary(cohort_id: int, db: Session = Depends(get_db)):
    """
    Aggregated stats for a saved cohort: gender split, avg age, age distribution.
    Used by Cohort Builder right panel summary.
    """
    result = CohortService.get_cohort_summary(db, cohort_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Cohort not found")
    return result

@app.get("/cohorts/{cohort_id}/data", tags=["Cohorts"])
def get_cohort_data(
    cohort_id: int,
    page: int = 1,
    page_size: int = 10,
    search: str = "",
    sort_by: str = "id",
    sort_order: str = "asc",
    db: Session = Depends(get_db)
):
    """Paginated + searchable + sortable cohort patient rows."""
    rows, total = CohortService.get_cohort_data(
        db, cohort_id, page=page, page_size=page_size, 
        search=search, sort_by=sort_by, sort_order=sort_order
    )
    if rows is None:
        raise HTTPException(status_code=404, detail="Cohort not found")
    
    return {
        "cohort_id": cohort_id,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": max(1, (total + page_size - 1) // page_size),
        "rows": [{"id": r.id, "label": r.label, "data": r.data} for r in rows],
    }

@app.get("/cohorts/{cohort_id}/export", tags=["Cohorts"])
def export_cohort(cohort_id: int, format: str = "csv", db: Session = Depends(get_db)):
    """
    Server-side CSV, JSON, Excel, or PDF export of cohort patient rows.
    """
    import csv
    import io
    import json as _json
    import pandas as pd
    from fpdf import FPDF

    rows, _ = CohortService.get_cohort_data(db, cohort_id, page_size=999999)
    if rows is None:
        raise HTTPException(status_code=404, detail="Cohort not found")
    
    # Prepare flat data for export
    export_data = []
    all_keys: set = set()
    for r in rows:
        row_dict = {"id": r.id, "label": r.label}
        if r.data:
            row_dict.update(r.data)
            all_keys.update(r.data.keys())
        export_data.append(row_dict)
    
    filename_base = f"cohort_{cohort_id}"

    if format == "json":
        content = _json.dumps(export_data, indent=2)
        return StreamingResponse(
            io.BytesIO(content.encode()),
            media_type="application/json",
            headers={"Content-Disposition": f"attachment; filename={filename_base}.json"}
        )
    
    elif format == "excel":
        output = io.BytesIO()
        df = pd.DataFrame(export_data)
        with pd.ExcelWriter(output, engine='openpyxl') as writer:
            df.to_excel(writer, index=False, sheet_name='Cohort Data')
        output.seek(0)
        return StreamingResponse(
            output,
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={"Content-Disposition": f"attachment; filename={filename_base}.xlsx"}
        )

    elif format == "pdf":
        pdf = FPDF()
        pdf.add_page()
        pdf.set_font("Arial", "B", 16)
        pdf.cell(0, 10, f"Cohort Export - ID: {cohort_id}", ln=True, align='C')
        pdf.ln(10)
        
        pdf.set_font("Arial", size=10)
        # Table Header
        headers = ["ID", "Label"] + sorted(list(all_keys))
        # Simple table implementation (might need truncation if too many columns)
        col_width = pdf.epw / min(len(headers), 5) # limit columns in PDF for readability
        
        pdf.set_font("Arial", "B", 8)
        for h in headers[:5]:
            pdf.cell(col_width, 10, str(h).capitalize(), border=1)
        pdf.ln()
        
        pdf.set_font("Arial", size=8)
        for row in export_data:
            for h in headers[:5]:
                pdf.cell(col_width, 10, str(row.get(h, "")), border=1)
            pdf.ln()
            
        output = io.BytesIO(pdf.output())
        return StreamingResponse(
            output,
            media_type="application/pdf",
            headers={"Content-Disposition": f"attachment; filename={filename_base}.pdf"}
        )

    # Default CSV
    output = io.StringIO()
    if export_data:
        fieldnames = ["id", "label"] + sorted(list(all_keys))
        writer = csv.DictWriter(output, fieldnames=fieldnames, extrasaction="ignore")
        writer.writeheader()
        writer.writerows(export_data)
    
    return StreamingResponse(
        io.BytesIO(output.getvalue().encode()),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename={filename_base}.csv"}
    )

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
