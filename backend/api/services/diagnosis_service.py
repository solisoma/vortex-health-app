from sqlalchemy.orm import Session
from db.models import DiagnosisSession, Patient
from diagnosis.diagnoser import Diagnoser

class DiagnosisService:
    @staticmethod
    def run_diagnosis(db: Session, patient_name: str, symptoms: str, image_base64: str = None, document_ids: list = None):
        engine = Diagnoser()
        
        for update in engine.diagnose_stream(patient_name, symptoms, image_base64, document_ids):
            yield update

        # Save to DB after streaming finishes
        if engine.final_result:
            # Find or create patient
            patient = db.query(Patient).filter(Patient.name == patient_name).first()
            if not patient:
                patient = Patient(name=patient_name)
                db.add(patient)
                db.flush()
                
            db.add(DiagnosisSession(
                patient_id=patient.id,
                symptoms_text=symptoms,
                image_base64=image_base64,
                document_ids=document_ids,
                result_data=engine.final_result
            ))
            db.commit()

    @staticmethod
    def get_history(db: Session):
        return db.query(DiagnosisSession).join(Patient).order_by(DiagnosisSession.created_at.desc()).all()

    @staticmethod
    def get_patient_names(db: Session):
        rows = db.query(Patient.name).all()
        return [row.name for row in rows]

    @staticmethod
    def get_patient_records(db: Session, patient_name: str):
        return db.query(DiagnosisSession).join(Patient).filter(Patient.name == patient_name).order_by(DiagnosisSession.created_at.desc()).all()

    @staticmethod
    def get_session(db: Session, session_id: int):
        return db.query(DiagnosisSession).filter(DiagnosisSession.id == session_id).first()

    @staticmethod
    def delete_session(db: Session, session_id: int):
        session = db.query(DiagnosisSession).filter(DiagnosisSession.id == session_id).first()
        if session:
            db.delete(session)
            db.commit()
            return True
        return False
