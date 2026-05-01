from pydantic import BaseModel, Field
from typing import Dict, List, Optional, Union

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
