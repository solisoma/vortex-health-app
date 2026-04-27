import sys
import os
import uvicorn
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from pipeline.ingestor import Ingestor
from pipeline.ingestion_models import Branch

app = FastAPI(title="Health Assistant RAG Pipeline", version="1.0")

class IngestRequest(BaseModel):
    document_id: str
    file_path: str

@app.get("/")
def read_root():
    return {"status": "Backend is running!"}

@app.post("/ingest", response_model=Branch)
def ingest_document(request: IngestRequest):
    """
    Entry point for hospitals to plug in their proprietary data.
    Takes a file path, parses it using the RAPTOR Stateful Parser,
    and returns the Semantic Tree (Branch structure).
    """
    try:
        print(f"Starting ingestion for document: {request.document_id}")
        
        # Ingestor handles routing to PDF or Media automatically
        document_tree = Ingestor.process_file(
            document_id=request.document_id, 
            file_path=request.file_path
        )
        
        return document_tree
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    uvicorn.run("api.main:app", host="0.0.0.0", port=8000, reload=True)
