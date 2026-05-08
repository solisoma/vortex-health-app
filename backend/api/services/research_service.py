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

        # Save the final result to DB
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
            db.delete(session)
            db.commit()
            return True
        return False

    @staticmethod
    def get_session(db: Session, session_id: int):
        """GET /research/{session_id} — full session + result_data."""
        s = db.query(ResearchSession).filter(ResearchSession.id == session_id).first()
        if not s:
            return None
        return {
            "id": s.id,
            "query_text": s.query_text,
            "document_ids": s.document_ids,
            "result_data": s.result_data,
            "created_at": s.created_at.isoformat() if s.created_at else None,
        }

    @staticmethod
    def get_findings(db: Session, session_id: int, page: int = 1, page_size: int = 1):
        """GET /research/{session_id}/findings?page=N — paginated findings + citations."""
        s = db.query(ResearchSession).filter(ResearchSession.id == session_id).first()
        if not s:
            return None
        rows = (
            db.query(ResearchResultRow)
            .filter(ResearchResultRow.session_id == session_id)
            .order_by(ResearchResultRow.id)
            .all()
        )
        total = len(rows)
        start = (page - 1) * page_size
        page_rows = rows[start: start + page_size]
        result_data = s.result_data or {}
        citations = result_data.get("citations", [])
        findings = []
        for row in page_rows:
            linked_citation = next(
                (c for c in citations if c.get("patient_id") == row.label), None
            )
            findings.append({
                "id": row.id,
                "patient_id": row.label,
                "data": row.data or {},
                "citation": linked_citation,
            })
        return {
            "session_id": session_id,
            "query_text": s.query_text,
            "total_findings": total,
            "page": page,
            "page_size": page_size,
            "total_pages": max(1, (total + page_size - 1) // page_size),
            "findings": findings,
        }

    @staticmethod
    def get_schema(db: Session, session_id: int):
        """GET /research/{session_id}/schema — available field keys for cohort filter dropdowns."""
        s = db.query(ResearchSession).filter(ResearchSession.id == session_id).first()
        if not s:
            return None
        rows = db.query(ResearchResultRow).filter(ResearchResultRow.session_id == session_id).limit(50).all()
        all_keys: set = set()
        for row in rows:
            if row.data and isinstance(row.data, dict):
                all_keys.update(row.data.keys())
        result_data = s.result_data or {}
        for entry in result_data.get("data_table", []):
            attrs = entry.get("extracted_attributes", {})
            if isinstance(attrs, dict):
                all_keys.update(attrs.keys())
        return sorted(list(all_keys))
