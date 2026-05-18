from sqlalchemy.orm import Session
from db.models import ResearchSession, ResearchResultRow
from retrieval.retriever import DocumentRetriever

class ResearchService:
    @staticmethod
    def run_query(db: Session, query: str, document_ids: list, cancel_event=None):
        retriever = DocumentRetriever(document_id=document_ids, cancel_event=cancel_event)

        for update in retriever.query_stream(query):
            yield update

        final_result = retriever.final_result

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
    def get_session(db: Session, session_id: int):
        return db.query(ResearchSession).filter(ResearchSession.id == session_id).first()

    @staticmethod
    def get_findings_paginated(db: Session, session_id: int, page: int = 1, size: int = 20):
        session = db.query(ResearchSession).filter(ResearchSession.id == session_id).first()
        if not session:
            return {"session_id": session_id, "total_findings": 0, "page": page, "total_pages": 1, "findings": []}

        all_citations = (session.result_data or {}).get("all_citations", [])

        # Paginate over actual citations — these are what was literally cited
        if all_citations:
            total = len(all_citations)
            total_pages = max(1, (total + size - 1) // size)
            offset = (page - 1) * size
            page_citations = all_citations[offset:offset + size]

            # Build patient data lookup so we can enrich citations with extracted attributes
            rows = db.query(ResearchResultRow).filter(ResearchResultRow.session_id == session_id).all()
            patient_data = {r.label: r.data for r in rows if r.label}

            findings = []
            for i, cit in enumerate(page_citations):
                pid = cit.get("patient_id") or cit.get("patient_name")
                findings.append({
                    "id": offset + i + 1,
                    "patient_id": pid or f"Citation {offset + i + 1}",
                    "data": patient_data.get(pid, {}) if pid else {},
                    "citation": {
                        "document_id": cit.get("document_id"),
                        "page": cit.get("page") or cit.get("page_number"),
                        "quote": cit.get("quote") or cit.get("exact_quote"),
                        "confidence": cit.get("confidence", 0.96),
                    },
                })

            return {
                "session_id": session_id,
                "total_findings": total,
                "page": page,
                "total_pages": total_pages,
                "findings": findings,
            }

        # Fallback: paginate over ResearchResultRow records if no citations exist
        offset = (page - 1) * size
        total = db.query(ResearchResultRow).filter(ResearchResultRow.session_id == session_id).count()
        rows = (
            db.query(ResearchResultRow)
            .filter(ResearchResultRow.session_id == session_id)
            .offset(offset).limit(size).all()
        )
        total_pages = max(1, (total + size - 1) // size)
        findings = [{"id": r.id, "patient_id": r.label, "data": r.data, "citation": None} for r in rows]
        return {
            "session_id": session_id,
            "total_findings": total,
            "page": page,
            "total_pages": total_pages,
            "findings": findings,
        }

    @staticmethod
    def get_schema(db: Session, session_id: int):
        rows = db.query(ResearchResultRow.data).filter(ResearchResultRow.session_id == session_id).all()
        schema_keys = set()
        for row in rows:
            if isinstance(row.data, dict):
                schema_keys.update(row.data.keys())
        return list(schema_keys)

    @staticmethod
    def delete_session(db: Session, session_id: int):
        session = db.query(ResearchSession).filter(ResearchSession.id == session_id).first()
        if session:
            db.delete(session)
            db.commit()
            return True
        return False
