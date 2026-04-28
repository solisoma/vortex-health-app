from sqlalchemy import Column, String, Integer, JSON, DateTime
from sqlalchemy.sql import func
from .session import Base

class DocumentTree(Base):
    __tablename__ = "document_trees"

    id = Column(Integer, primary_key=True, index=True)
    document_id = Column(String, unique=True, index=True, nullable=False)
    file_name = Column(String, nullable=True)
    tree_data = Column(JSON, nullable=False)
    n_value = Column(Integer, nullable=True, default=5)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

class IngestionCheckpoint(Base):
    __tablename__ = "ingestion_checkpoints"

    id = Column(Integer, primary_key=True, index=True)
    document_id = Column(String, index=True, nullable=False)
    checkpoint_suffix = Column(String, nullable=True) # e.g. "_media"
    state_data = Column(JSON, nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
