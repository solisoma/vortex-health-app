from sqlalchemy import Column, String, Integer, JSON, DateTime, Text, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from .session import Base

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    role = Column(String, nullable=False, default="researcher")  # doctor | researcher | both
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class DocumentTree(Base):
    __tablename__ = "document_trees"
    id = Column(Integer, primary_key=True, index=True)
    document_id = Column(String, unique=True, index=True, nullable=False)
    file_name = Column(String, nullable=True)
    tree_data = Column(JSON, nullable=False)
    n_value = Column(Integer, nullable=True, default=5)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

class Patient(Base):
    __tablename__ = "patients"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True, index=True, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    diagnosis_sessions = relationship("DiagnosisSession", back_populates="patient", cascade="all, delete-orphan")

class DiagnosisSession(Base):
    __tablename__ = "diagnosis_sessions"
    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("patients.id"))
    symptoms_text = Column(Text, nullable=False)
    image_base64 = Column(Text, nullable=True) 
    document_ids = Column(JSON, nullable=True)
    result_data = Column(JSON, nullable=False)      # Stores full DiagnosisResponse
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    patient = relationship("Patient", back_populates="diagnosis_sessions")

class ResearchSession(Base):
    __tablename__ = "research_sessions"
    id = Column(Integer, primary_key=True, index=True)
    query_text = Column(Text, nullable=False)
    document_ids = Column(JSON, nullable=False)
    result_data = Column(JSON, nullable=False)      # Stores full ResearchResponse
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Source for result rows
    result_rows = relationship("ResearchResultRow", back_populates="session", cascade="all, delete-orphan")
    cohorts = relationship("Cohort", back_populates="session", cascade="all, delete-orphan")

class ResearchResultRow(Base):
    __tablename__ = "research_result_rows"
    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("research_sessions.id"))
    label = Column(String, index=True)              # e.g. "Patient 001" or "Subject X"
    data = Column(JSON, nullable=False)             # e.g. {"age": 15, "drug": "A"}
    
    session = relationship("ResearchSession", back_populates="result_rows")

class Cohort(Base):
    __tablename__ = "cohorts"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    research_session_id = Column(Integer, ForeignKey("research_sessions.id"))
    
    # The "Logic" of the cohort. e.g. {"age": {"min": 18}, "drug": "A"}
    filter_criteria = Column(JSON, nullable=False)
    
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    session = relationship("ResearchSession", back_populates="cohorts")

class IngestionCheckpoint(Base):
    __tablename__ = "ingestion_checkpoints"
    id = Column(Integer, primary_key=True, index=True)
    document_id = Column(String, index=True, nullable=False)
    checkpoint_suffix = Column(String, nullable=True)
    state_data = Column(JSON, nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
