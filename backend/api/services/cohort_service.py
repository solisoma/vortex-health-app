import csv
import io
from sqlalchemy import cast, String, Integer
from sqlalchemy.orm import Session
from db.models import Cohort, ResearchResultRow

class CohortService:
    @staticmethod
    def create_cohort(db: Session, name: str, description: str, session_id: int, filters: dict):
        cohort = Cohort(
            name=name,
            description=description,
            research_session_id=session_id,
            filter_criteria=filters
        )
        db.add(cohort)
        db.commit()
        db.refresh(cohort)
        return cohort

    @staticmethod
    def list_cohorts(db: Session):
        return db.query(Cohort).order_by(Cohort.created_at.desc()).all()

    @staticmethod
    def _build_filter_query(db: Session, session_id: int, filters: dict):
        query = db.query(ResearchResultRow).filter(ResearchResultRow.session_id == session_id)
        for key, value in filters.items():
            if isinstance(value, dict):
                if "min" in value:
                    query = query.filter(cast(ResearchResultRow.data[key].astext, String).cast(Integer) >= value["min"])
                if "max" in value:
                    query = query.filter(cast(ResearchResultRow.data[key].astext, String).cast(Integer) <= value["max"])
            elif isinstance(value, list):
                query = query.filter(ResearchResultRow.data[key].astext.in_([str(v) for v in value]))
            else:
                query = query.filter(ResearchResultRow.data[key].astext == str(value))
        return query

    @staticmethod
    def get_cohort_data(db: Session, cohort_id: int, page: int = 1, size: int = 50):
        cohort = db.query(Cohort).filter(Cohort.id == cohort_id).first()
        if not cohort:
            return None
        query = CohortService._build_filter_query(db, cohort.research_session_id, cohort.filter_criteria)
        offset = (page - 1) * size
        total = query.count()
        rows = query.offset(offset).limit(size).all()
        return {
            "total": total,
            "page": page,
            "size": size,
            "items": [{"id": r.id, "label": r.label, "data": r.data} for r in rows]
        }

    @staticmethod
    def preview_cohort(db: Session, session_id: int, filters: dict):
        query = CohortService._build_filter_query(db, session_id, filters)
        total = query.count()
        sample = query.limit(5).all()
        return {
            "total": total,
            "sample": [{"id": r.id, "label": r.label, "data": r.data} for r in sample]
        }

    @staticmethod
    def get_cohort_summary(db: Session, cohort_id: int):
        cohort = db.query(Cohort).filter(Cohort.id == cohort_id).first()
        if not cohort:
            return None
        query = CohortService._build_filter_query(db, cohort.research_session_id, cohort.filter_criteria)
        total = query.count()
        
        rows = query.all()
        summary = {"total": total, "stats": {}}
        for row in rows:
            for k, v in row.data.items():
                if k not in summary["stats"]:
                    summary["stats"][k] = {}
                v_str = str(v)
                summary["stats"][k][v_str] = summary["stats"][k].get(v_str, 0) + 1
        
        return summary

    @staticmethod
    def export_cohort(db: Session, cohort_id: int, format: str = "csv"):
        cohort = db.query(Cohort).filter(Cohort.id == cohort_id).first()
        if not cohort:
            return None
        
        query = CohortService._build_filter_query(db, cohort.research_session_id, cohort.filter_criteria)
        rows = query.all()
        
        if format == "csv":
            output = io.StringIO()
            if not rows:
                return output.getvalue()
                
            # Get all possible keys across the filtered rows to form the CSV headers
            keys = set()
            for r in rows:
                if isinstance(r.data, dict):
                    keys.update(r.data.keys())
            fieldnames = ["id", "label"] + list(keys)
            
            writer = csv.DictWriter(output, fieldnames=fieldnames)
            writer.writeheader()
            for r in rows:
                row_dict = {"id": r.id, "label": r.label}
                if isinstance(r.data, dict):
                    row_dict.update(r.data)
                writer.writerow(row_dict)
                
            return output.getvalue()
            
        return None
