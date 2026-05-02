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
    def get_cohort_data(db: Session, cohort_id: int):
        cohort = db.query(Cohort).filter(Cohort.id == cohort_id).first()
        if not cohort:
            return None

        # Build dynamic SQL query
        query = db.query(ResearchResultRow).filter(ResearchResultRow.session_id == cohort.research_session_id)

        # Apply filters in SQL
        for key, value in cohort.filter_criteria.items():
            if isinstance(value, dict):
                # Handle ranges (e.g. {"min": 10, "max": 20})
                if "min" in value:
                    query = query.filter(cast(ResearchResultRow.data[key].astext, String).cast(Integer) >= value["min"])
                if "max" in value:
                    query = query.filter(cast(ResearchResultRow.data[key].astext, String).cast(Integer) <= value["max"])
            elif isinstance(value, list):
                # Handle list match (IN clause)
                query = query.filter(ResearchResultRow.data[key].astext.in_([str(v) for v in value]))
            else:
                # Handle exact match
                query = query.filter(ResearchResultRow.data[key].astext == str(value))

        return query.all()
