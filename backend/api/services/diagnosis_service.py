from sqlalchemy.orm import Session
from db.models import DiagnosisSession
from diagnosis.diagnoser import Diagnoser

class DiagnosisService:
    @staticmethod
    def run_diagnosis(db: Session, patient_name: str, symptoms: str, image_base64: str = None, document_ids: list = None):
        engine = Diagnoser()
        result = engine.diagnose(
            symptoms=symptoms,
            image_base64=image_base64,
            document_ids=document_ids or [],
        )

        # Save Diagnosis Session
        db.add(DiagnosisSession(
            patient_name=patient_name,
            symptoms_text=symptoms,
            image_base64=image_base64,
            document_ids=document_ids,
            result_data=result.model_dump()
        ))
        db.commit()
        return result

    @staticmethod
    def get_history(db: Session):
        return db.query(DiagnosisSession).order_by(DiagnosisSession.created_at.desc()).all()
