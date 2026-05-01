from sqlalchemy.orm import Session
from db.models import ResearchSession, ResearchResultRow
from retrieval.retriever import DocumentRetriever

class ResearchService:
    @staticmethod
    def run_query(db: Session, query: str, document_ids: list):
        retriever = DocumentRetriever(document_id=document_ids)
        result = retriever.query(query)

        # 1. Save Research Session
        session = ResearchSession(
            query_text=query,
            document_ids=document_ids,
            result_data=result.model_dump()
        )
        db.add(session)
        db.flush() # Get session ID

        # 2. Save Data Points (Result Rows)
        if result.data_table:
            for row in result.data_table:
                db.add(ResearchResultRow(
                    session_id=session.id,
                    label=row.patient_id,
                    data=row.extracted_attributes
                ))
        
        db.commit()
        return result

    @staticmethod
    def get_history(db: Session):
        return db.query(ResearchSession).order_by(ResearchSession.created_at.desc()).all()
