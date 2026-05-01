from enum import Enum
from pydantic import BaseModel, Field
from typing import Dict, List, Optional, Union

# ── Research response models ───────────────────────────────────────────────────

class PageCitation(BaseModel):
    document_id: str
    page_number: Union[int, str]
    exact_quote: str

class DynamicDataRow(BaseModel):
    patient_id: str
    extracted_attributes: Dict[str, str] = Field(default_factory=dict, description="Key-value pairs of patient data")

class ChartDataPoint(BaseModel):
    label: str
    value: float

class ChartConfiguration(BaseModel):
    chart_type: str = Field(..., description="bar, line, or pie")
    title: str
    data_points: List[ChartDataPoint]

class ResearchResponse(BaseModel):
    narrative_summary: str = Field(..., description="Professional medical summary of findings")
    data_table: Optional[List[DynamicDataRow]] = None
    chart: Optional[ChartConfiguration] = None
    all_citations: List[PageCitation] = Field(..., description="Citations used. For media, use timestamps in the page_number field.")

# ── Diagnosis response models ──────────────────────────────────────────────────

class ConditionLikelihood(str, Enum):
    LIKELY   = "LIKELY"    # Strong match — high probability
    POSSIBLE = "POSSIBLE"  # Partial match — consider it
    UNLIKELY = "UNLIKELY"  # Low probability — included for completeness

class SeverityLevel(str, Enum):
    EMERGENCY = "EMERGENCY"  # Life-threatening — immediate action required
    URGENT    = "URGENT"     # Needs same-day medical attention
    MODERATE  = "MODERATE"   # Needs attention but not immediately life-threatening
    MILD      = "MILD"       # Can be managed at home with monitoring
    NONE      = "NONE"       # No significant concern identified

class PossibleCondition(BaseModel):
    name: str = Field(..., description="Name of the medical condition")
    likelihood: ConditionLikelihood = Field(..., description="LIKELY, POSSIBLE, or UNLIKELY")
    probability: float = Field(..., description="Estimated probability 0-100", ge=0, le=100)
    context_note: str = Field(..., description="Short contextual note e.g. 'Common in your region'")
    reasoning: str = Field(..., description="Brief clinical reasoning for flagging this condition")

class Recommendation(BaseModel):
    title: str = Field(..., description="Short action title e.g. 'Run Malaria Test'")
    description: str = Field(..., description="Detailed actionable guidance for the doctor")

class DiagnosisResponse(BaseModel):
    possible_conditions: List[PossibleCondition] = Field(
        ..., description="Ranked list of possible conditions, most likely first"
    )
    severity: SeverityLevel = Field(..., description="Overall severity assessment")
    severity_action: str = Field(..., description="Primary action to take e.g. 'Refer to Higher Facility'")
    severity_note: str = Field(..., description="Brief explanation of the severity assessment")
    recommendations: List[Recommendation] = Field(..., description="Ordered list of recommended next steps")
