from sqlalchemy.orm import Session
from db.models import DiagnosisSession
from diagnosis.diagnoser import Diagnoser

class DiagnosisService:
    @staticmethod
    def run_diagnosis(db: Session, patient_name: str, symptoms: str, image_base64: str = None, document_ids: list = None):
        engine = Diagnoser()
        
        for update in engine.diagnose_stream(patient_name, symptoms, image_base64, document_ids):
            yield update

        # Save to DB after streaming finishes
        if engine.final_result:
            db.add(DiagnosisSession(
                patient_name=patient_name,
                symptoms_text=symptoms,
                image_base64=image_base64,
                document_ids=document_ids,
                result_data=engine.final_result
            ))
            db.commit()

    @staticmethod
    def get_history(db: Session):
        return db.query(DiagnosisSession).order_by(DiagnosisSession.created_at.desc()).all()

    @staticmethod
    def delete_session(db: Session, session_id: int):
        session = db.query(DiagnosisSession).filter(DiagnosisSession.id == session_id).first()
        if session:
            db.delete(session)
            db.commit()
            return True
        return False
