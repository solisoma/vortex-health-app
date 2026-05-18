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
    def update_cohort(db: Session, cohort_id: int, name: str, filter_criteria: dict):
        cohort = db.query(Cohort).filter(Cohort.id == cohort_id).first()
        if not cohort:
            return None
        cohort.name = name
        cohort.filter_criteria = filter_criteria
        db.commit()
        db.refresh(cohort)
        return cohort

    @staticmethod
    def delete_cohort(db: Session, cohort_id: int) -> bool:
        cohort = db.query(Cohort).filter(Cohort.id == cohort_id).first()
        if not cohort:
            return False
        db.delete(cohort)
        db.commit()
        return True

    @staticmethod
    def list_cohorts(db: Session):
        return db.query(Cohort).order_by(Cohort.created_at.desc()).all()

    @staticmethod
    def _apply_criteria(query, filters, negate: bool = False, match_mode: str = "AND"):
        from sqlalchemy import not_, or_
        # Normalize: accept list [{field,op,value}] or legacy dict {field: {op,value}}
        if isinstance(filters, list):
            items = [(f["field"], {"op": f.get("op", "equals"), "value": f.get("value", "")})
                     for f in filters if f.get("field")]
        else:
            items = list(filters.items())

        conditions = []
        for key, value in items:
            cond = None
            if isinstance(value, dict) and "op" in value:
                op = value.get("op", "equals")
                val = value.get("value")
                if op == "contains" and val is not None:
                    cond = ResearchResultRow.data[key].as_string().contains(str(val))
                elif op == "exists":
                    cond = ResearchResultRow.data[key] != None
                elif val is not None:
                    cond = ResearchResultRow.data[key].as_string() == str(val)
            elif isinstance(value, dict):
                if "min" in value:
                    cond = cast(ResearchResultRow.data[key].as_string(), Integer) >= value["min"]
                    conditions.append(not_(cond) if negate else cond)
                if "max" in value:
                    cond = cast(ResearchResultRow.data[key].as_string(), Integer) <= value["max"]
                    conditions.append(not_(cond) if negate else cond)
                continue
            elif isinstance(value, list):
                cond = ResearchResultRow.data[key].as_string().in_([str(v) for v in value])
            else:
                cond = ResearchResultRow.data[key].as_string() == str(value)

            if cond is not None:
                conditions.append(not_(cond) if negate else cond)

        if not conditions:
            return query

        if match_mode == "OR":
            query = query.filter(or_(*conditions))
        else:
            for cond in conditions:
                query = query.filter(cond)

        return query

    @staticmethod
    def _build_filter_query(
        db: Session,
        session_id: int,
        filters,
        exclusions=None,
        filter_mode: str = "AND",
        exclusion_mode: str = "AND",
    ):
        query = db.query(ResearchResultRow).filter(ResearchResultRow.session_id == session_id)
        query = CohortService._apply_criteria(query, filters, match_mode=filter_mode)
        if exclusions:
            query = CohortService._apply_criteria(query, exclusions, negate=True, match_mode=exclusion_mode)
        return query

    @staticmethod
    def _compute_demographics(rows):
        """Compute gender and age distribution from a list of ResearchResultRow objects."""
        gender_counts = {"female": 0, "male": 0}
        ages = []

        for row in rows:
            data = row.data or {}

            gender = str(data.get("Gender") or data.get("gender") or "").strip().lower()
            if gender in ("female", "f"):
                gender_counts["female"] += 1
            elif gender in ("male", "m"):
                gender_counts["male"] += 1

            age_val = data.get("Age") or data.get("age")
            try:
                ages.append(int(float(str(age_val))))
            except (TypeError, ValueError):
                pass

        total = len(rows) or 1
        age_buckets = {"18-30": 0, "31-45": 0, "46-60": 0, "60+": 0}
        for age in ages:
            if age <= 30:
                age_buckets["18-30"] += 1
            elif age <= 45:
                age_buckets["31-45"] += 1
            elif age <= 60:
                age_buckets["46-60"] += 1
            else:
                age_buckets["60+"] += 1

        age_total = len(ages) or 1

        return {
            "gender": {
                "female": gender_counts["female"],
                "male": gender_counts["male"],
                "female_pct": round(gender_counts["female"] / total * 100),
                "male_pct": round(gender_counts["male"] / total * 100),
            },
            "avg_age": round(sum(ages) / len(ages)) if ages else 0,
            "age_distribution": {
                k: {"count": v, "pct": round(v / age_total * 100)}
                for k, v in age_buckets.items()
            },
        }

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
    def preview_cohort(
        db: Session,
        session_id: int,
        filters,
        exclusions=None,
        filter_mode: str = "AND",
        exclusion_mode: str = "AND",
    ):
        query = CohortService._build_filter_query(
            db, session_id, filters, exclusions, filter_mode, exclusion_mode
        )
        all_rows = query.all()
        total = len(all_rows)
        sample = all_rows[:5]
        summary = CohortService._compute_demographics(all_rows)

        return {
            "total": total,
            "total_matches": total,
            "sample": [{"id": r.id, "label": r.label, "data": r.data} for r in sample],
            "summary": summary,
        }

    @staticmethod
    def get_cohort_summary(db: Session, cohort_id: int):
        cohort = db.query(Cohort).filter(Cohort.id == cohort_id).first()
        if not cohort:
            return None
        query = CohortService._build_filter_query(db, cohort.research_session_id, cohort.filter_criteria)
        rows = query.all()
        total = len(rows)
        summary = CohortService._compute_demographics(rows)

        field_stats = {}
        for row in rows:
            for k, v in (row.data or {}).items():
                if k not in field_stats:
                    field_stats[k] = {}
                v_str = str(v)
                field_stats[k][v_str] = field_stats[k].get(v_str, 0) + 1

        return {"total": total, "stats": field_stats, "summary": summary}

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

            keys = set()
            for r in rows:
                if isinstance(r.data, dict):
                    keys.update(r.data.keys())
            fieldnames = ["id", "label"] + sorted(keys)

            writer = csv.DictWriter(output, fieldnames=fieldnames)
            writer.writeheader()
            for r in rows:
                row_dict = {"id": r.id, "label": r.label}
                if isinstance(r.data, dict):
                    row_dict.update(r.data)
                writer.writerow(row_dict)

            return output.getvalue()

        return None
