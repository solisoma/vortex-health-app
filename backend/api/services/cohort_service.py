import json
from sqlalchemy.orm import Session
from db.models import Cohort, ResearchResultRow

class CohortService:

    @staticmethod
    def _matches_filters(data: dict, filters: dict) -> bool:
        """Pure-Python filter applied after fetching all rows (SQLite JSON compat)."""
        for key, value in filters.items():
            raw = data.get(key)
            if raw is None:
                return False
            if isinstance(value, dict):
                try:
                    num = float(raw)
                except (ValueError, TypeError):
                    return False
                if "min" in value and num < value["min"]:
                    return False
                if "max" in value and num > value["max"]:
                    return False
            elif isinstance(value, list):
                if str(raw) not in [str(v) for v in value]:
                    return False
            else:
                if str(raw).lower() != str(value).lower():
                    return False
        return True

    @staticmethod
    def _get_session_rows(db: Session, session_id: int):
        return db.query(ResearchResultRow).filter(
            ResearchResultRow.session_id == session_id
        ).all()

    @staticmethod
    def apply_filters(db: Session, session_id: int, filters: dict):
        """Preview: return matching rows without saving a cohort."""
        rows = CohortService._get_session_rows(db, session_id)
        return [r for r in rows if CohortService._matches_filters(r.data or {}, filters)]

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
    def get_cohort_data(db: Session, cohort_id: int, page: int = 1, page_size: int = 20, search: str = "", sort_by: str = "id", sort_order: str = "asc"):
        cohort = db.query(Cohort).filter(Cohort.id == cohort_id).first()
        if not cohort:
            return None, 0
        
        rows = CohortService._get_session_rows(db, cohort.research_session_id)
        filtered = [r for r in rows if CohortService._matches_filters(r.data or {}, cohort.filter_criteria)]
        
        # Apply Search
        if search:
            search = search.lower()
            filtered = [
                r for r in filtered 
                if search in str(r.label).lower() or any(search in str(v).lower() for v in (r.data or {}).values())
            ]
        
        # Apply Sort
        reverse = (sort_order.lower() == "desc")
        if sort_by == "label":
            filtered.sort(key=lambda x: str(x.label), reverse=reverse)
        elif sort_by == "id":
            filtered.sort(key=lambda x: x.id, reverse=reverse)
        else:
            # Sort by a field in 'data'
            filtered.sort(key=lambda x: str((x.data or {}).get(sort_by, "")), reverse=reverse)

        total = len(filtered)
        start = (page - 1) * page_size
        paged_rows = filtered[start : start + page_size]
        
        return paged_rows, total

    @staticmethod
    def get_cohort_summary(db: Session, cohort_id: int):
        rows, _ = CohortService.get_cohort_data(db, cohort_id, page_size=999999) # Get all for summary
        if rows is None:
            return None
        total = len(rows)
        male = 0
        female = 0
        ages = []
        age_buckets = {"18-30": 0, "31-45": 0, "46-60": 0, "60+": 0}
        for row in rows:
            data = row.data or {}
            gender = str(data.get("gender", "")).lower()
            if gender == "male":
                male += 1
            elif gender == "female":
                female += 1
            try:
                age = int(data.get("age", 0))
                if age > 0:
                    ages.append(age)
                    if age <= 30:
                        age_buckets["18-30"] += 1
                    elif age <= 45:
                        age_buckets["31-45"] += 1
                    elif age <= 60:
                        age_buckets["46-60"] += 1
                    else:
                        age_buckets["60+"] += 1
            except (ValueError, TypeError):
                pass
        avg_age = round(sum(ages) / len(ages), 1) if ages else 0

        def pct(n):
            return round((n / total) * 100, 1) if total else 0

        return {
            "cohort_id": cohort_id,
            "total": total,
            "gender": {
                "male": male,
                "male_pct": pct(male),
                "female": female,
                "female_pct": pct(female),
            },
            "avg_age": avg_age,
            "age_distribution": {
                k: {"count": v, "pct": pct(v)} for k, v in age_buckets.items()
            },
        }
