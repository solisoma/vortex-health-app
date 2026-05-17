"""
Vortex Health — DB Seeder
Run from backend/ directory:
    python scripts/seed_db.py
"""
import sys, os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from db.session import SessionLocal, init_db
from db.models import DocumentTree, ResearchSession, ResearchResultRow, Cohort

init_db()
db = SessionLocal()

# ── Wipe existing seed data ────────────────────────────────────────────────────
print("Clearing old seed data...")
db.query(Cohort).delete()
db.query(ResearchResultRow).delete()
db.query(ResearchSession).delete()
db.query(DocumentTree).delete()
db.commit()

# ── 1. Documents ───────────────────────────────────────────────────────────────
print("Seeding documents...")
docs = [
    DocumentTree(
        document_id="doc_clinical_may",
        file_name="clinical_notes_batch_may.pdf",
        tree_data={
            "chunks": [f"chunk_{i}" for i in range(135)],   # ~45 pages
            "summary": "Clinical notes batch for May 2025 adverse event study.",
        },
    ),
    DocumentTree(
        document_id="doc_lab_q2",
        file_name="lab_results_q2_2025.pdf",
        tree_data={
            "chunks": [f"chunk_{i}" for i in range(60)],    # ~20 pages
            "summary": "Q2 2025 lab result aggregates across patient cohort.",
        },
    ),
]
db.add_all(docs)
db.commit()

# ── 2. Research Session ────────────────────────────────────────────────────────
print("Seeding research session...")
PATIENTS_RAW = [
    {"patient_id": "D772", "age": 51, "gender": "Male",   "symptoms": "Nausea, Headache",      "medication": "BetaBlock-X", "onset_date": "May 09, 2025", "severity": "Moderate", "quote": "Pt is a 51yo male presenting with nausea and headache after taking BetaBlock-X for 3 days. Symptoms started 05/09/2025.", "confidence": 0.96},
    {"patient_id": "C315", "age": 38, "gender": "Female", "symptoms": "Nausea",                "medication": "BetaBlock-X", "onset_date": "May 11, 2025", "severity": "Mild",     "quote": "38yo female reports mild nausea since starting BetaBlock-X. No vomiting. Continue monitoring.", "confidence": 0.91},
    {"patient_id": "E901", "age": 29, "gender": "Female", "symptoms": "Dizziness",             "medication": "BetaBlock-X", "onset_date": "May 12, 2025", "severity": "Mild",     "quote": "Patient E901 reports dizziness upon standing. Started BetaBlock-X 5 days ago. BP within range.", "confidence": 0.88},
    {"patient_id": "G110", "age": 54, "gender": "Female", "symptoms": "Dizziness, Fatigue",   "medication": "BetaBlock-X", "onset_date": "May 10, 2025", "severity": "Moderate", "quote": "54yo female with dizziness and fatigue. Currently on BetaBlock-X and Metformin. Consider dose adjustment.", "confidence": 0.93},
    {"patient_id": "J890", "age": 60, "gender": "Male",   "symptoms": "Dizziness",             "medication": "BetaBlock-X", "onset_date": "May 11, 2025", "severity": "Mild",     "quote": "Elderly male reports persistent dizziness. BetaBlock-X started 1 week ago. Orthostatic hypotension suspected.", "confidence": 0.87},
    {"patient_id": "A441", "age": 33, "gender": "Female", "symptoms": "Headache, Fatigue",     "medication": "CardioVex",   "onset_date": "May 08, 2025", "severity": "Mild",     "quote": "33yo female presents with headache and fatigue after initiating CardioVex therapy.", "confidence": 0.85},
    {"patient_id": "B203", "age": 47, "gender": "Male",   "symptoms": "Chest Tightness",       "medication": "CardioVex",   "onset_date": "May 07, 2025", "severity": "High",     "quote": "47yo male reports chest tightness and shortness of breath. Currently on CardioVex. Referred for ECG.", "confidence": 0.97},
    {"patient_id": "F552", "age": 41, "gender": "Female", "symptoms": "Nausea, Fatigue",       "medication": "BetaBlock-X", "onset_date": "May 13, 2025", "severity": "Moderate", "quote": "41yo female on BetaBlock-X experiencing persistent nausea and fatigue. Dose reduction considered.", "confidence": 0.90},
    {"patient_id": "H331", "age": 26, "gender": "Male",   "symptoms": "Dizziness, Headache",   "medication": "NeuroClear",  "onset_date": "May 14, 2025", "severity": "Mild",     "quote": "26yo male with dizziness and headache after first dose of NeuroClear. Symptoms resolved within 4 hours.", "confidence": 0.82},
    {"patient_id": "K770", "age": 58, "gender": "Female", "symptoms": "Nausea, Chest Pain",    "medication": "CardioVex",   "onset_date": "May 06, 2025", "severity": "High",     "quote": "58yo female on CardioVex with new onset nausea and chest pain. Cardiac workup initiated.", "confidence": 0.98},
    {"patient_id": "L120", "age": 44, "gender": "Male",   "symptoms": "Fatigue",               "medication": "BetaBlock-X", "onset_date": "May 15, 2025", "severity": "Mild",     "quote": "44yo male reports persistent fatigue after 2 weeks on BetaBlock-X. No other symptoms.", "confidence": 0.84},
    {"patient_id": "M881", "age": 36, "gender": "Female", "symptoms": "Dizziness, Nausea",     "medication": "NeuroClear",  "onset_date": "May 12, 2025", "severity": "Moderate", "quote": "36yo female reports dizziness and nausea. On NeuroClear for 10 days. Symptoms worsening.", "confidence": 0.92},
]

citations = [
    {
        "patient_id": p["patient_id"],
        "document_id": "doc_clinical_may",
        "page": 12 + i,
        "quote": p["quote"],
        "confidence": p["confidence"],
    }
    for i, p in enumerate(PATIENTS_RAW)
]

session = ResearchSession(
    query_text="Identify adverse drug reactions to BetaBlock-X and CardioVex in May 2025 patient batch",
    document_ids=["doc_clinical_may", "doc_lab_q2"],
    result_data={
        "summary": "Analysis identified 12 patients with adverse events across 3 medications (BetaBlock-X, CardioVex, NeuroClear). Most events were mild-to-moderate. 2 high-severity cardiac events flagged for CardioVex.",
        "citations": citations,
        "data_table": [
            {"patient_id": p["patient_id"], "extracted_attributes": p}
            for p in PATIENTS_RAW
        ],
    },
)
db.add(session)
db.flush()  # get session.id

# ── 3. Result Rows ─────────────────────────────────────────────────────────────
print("Seeding result rows...")
for p in PATIENTS_RAW:
    db.add(ResearchResultRow(
        session_id=session.id,
        label=p["patient_id"],
        data=p,
    ))
db.flush()

# ── 4. Cohorts ─────────────────────────────────────────────────────────────────
print("Seeding cohorts...")
cohorts = [
    Cohort(
        name="BetaBlock-X Adverse Events",
        description="All patients with reported adverse reactions to BetaBlock-X in May 2025",
        research_session_id=session.id,
        filter_criteria={"medication": "BetaBlock-X"},
    ),
    Cohort(
        name="High Severity Alerts",
        description="Patients flagged with high-severity adverse events across all medications",
        research_session_id=session.id,
        filter_criteria={"severity": "High"},
    ),
    Cohort(
        name="Female Patients 30-55",
        description="Female cohort aged between 30 and 55 for demographic sub-analysis",
        research_session_id=session.id,
        filter_criteria={"gender": "Female", "age": {"min": 30, "max": 55}},
    ),
]
db.add_all(cohorts)
db.commit()

print("\n✅ Seed complete!")
print(f"   Documents:       {len(docs)}")
print(f"   Research Session: #{session.id} ({len(PATIENTS_RAW)} findings)")
print(f"   Cohorts:         {len(cohorts)}")
print()
print("Open the app:")
print("  Citation Viewer  → http://localhost:3000/research/citations")
print("  Cohort Builder   → http://localhost:3000/research/cohort")
