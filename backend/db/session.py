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
    from .models import DocumentTree, IngestionCheckpoint, Patient, DiagnosisSession, ResearchSession, ResearchResultRow, Cohort, User  # noqa: F401
    Base.metadata.create_all(bind=engine)
    _apply_migrations()

def _apply_migrations():
    """Add missing columns to existing tables without dropping data."""
    from sqlalchemy import text, inspect
    inspector = inspect(engine)
    dialect = engine.dialect.name
    with engine.connect() as conn:
        # diagnosis_sessions.patient_id
        if "diagnosis_sessions" in inspector.get_table_names():
            cols = [c["name"] for c in inspector.get_columns("diagnosis_sessions")]
            if "patient_id" not in cols:
                conn.execute(text("ALTER TABLE diagnosis_sessions ADD COLUMN patient_id INTEGER REFERENCES patients(id)"))
                conn.commit()
            # Legacy denormalized column — name lives on patients; drop to match ORM
            if "patient_name" in cols:
                if dialect == "sqlite":
                    # Legacy ix from SQLAlchemy `index=True`; SQLite fails DROP COLUMN unless this is gone first.
                    conn.execute(text("DROP INDEX IF EXISTS ix_diagnosis_sessions_patient_name"))
                    conn.execute(text("ALTER TABLE diagnosis_sessions DROP COLUMN patient_name"))
                else:
                    conn.execute(text("ALTER TABLE diagnosis_sessions DROP COLUMN IF EXISTS patient_name"))
                conn.commit()
