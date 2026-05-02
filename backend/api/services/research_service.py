from sqlalchemy.orm import Session
from db.models import ResearchSession, ResearchResultRow
from retrieval.retriever import DocumentRetriever

class ResearchService:
    @staticmethod
    def run_query(db: Session, query: str, document_ids: list):
        retriever = DocumentRetriever(document_id=document_ids)
        
        for update in retriever.query_stream(query):
            yield update

        # Once streaming is done, use the result stored on the retriever object
        final_result = retriever.final_result


        # Once streaming is done, save the final result to DB
        if final_result:
            session = ResearchSession(
                query_text=query,
                document_ids=document_ids,
                result_data=final_result
            )
            db.add(session)
            db.flush()

            if final_result.get("data_table"):
                for row in final_result["data_table"]:
                    db.add(ResearchResultRow(
                        session_id=session.id,
                        label=row.get("patient_id"),
                        data=row.get("extracted_attributes")
                    ))
            db.commit()


    @staticmethod
    def get_history(db: Session):
        return db.query(ResearchSession).order_by(ResearchSession.created_at.desc()).all()

    @staticmethod
    def delete_session(db: Session, session_id: int):
        session = db.query(ResearchSession).filter(ResearchSession.id == session_id).first()
        if session:
            # Cascading delete should handle result rows if configured, 
            # otherwise we handle it here.
            db.delete(session)
            db.commit()
            return True
        return False
