import os
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base
from dotenv import load_dotenv

load_dotenv(override=True)

# Default to SQLite for local hackathon development
DEFAULT_DB_URL = "sqlite:///vortex_health.db"
DATABASE_URL = os.getenv("DATABASE_URL", DEFAULT_DB_URL)

engine = create_engine(
    DATABASE_URL, 
    # SQLite needs this for concurrent access in some cases, 
    # but not needed for PostgreSQL
    connect_args={"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def init_db():
    # Import ALL models so Base.metadata knows about every table
    from .models import DocumentTree, IngestionCheckpoint, Patient, DiagnosisSession, ResearchSession, ResearchResultRow, Cohort  # noqa: F401
    Base.metadata.create_all(bind=engine)
