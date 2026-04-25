from pydantic import BaseModel, Field
from typing import List, Optional, Dict

class PageCitation(BaseModel):
    document_id: str = Field(description="The file name or ID where the information was found")
    page_number: int = Field(description="The specific page number")
    exact_quote: str = Field(description="The exact sentence or paragraph from the page that proves the claim")

class DynamicDataRow(BaseModel):
    patient_id: str = Field(description="The anonymized ID of the patient")
    extracted_attributes: Dict[str, str] = Field(
        description="Dynamic dictionary of extracted features (e.g., {'Blood Pressure': '120/80', 'Age': '45'})"
    )
    citation: PageCitation = Field(description="The source page for this specific row of data")

class ChartDataPoint(BaseModel):
    label: str = Field(description="The X-axis label or category name")
    value: float = Field(description="The Y-axis numerical value")

class ChartConfiguration(BaseModel):
    chart_type: str = Field(description="Must be 'bar', 'pie', or 'line' depending on the data type")
    title: str = Field(description="A descriptive title for the chart")
    x_axis_label: Optional[str] = Field(description="Label for X axis (if applicable)")
    y_axis_label: Optional[str] = Field(description="Label for Y axis (if applicable)")
    data_points: List[ChartDataPoint] = Field(description="The actual data to plot")

class ResearchResponse(BaseModel):
    narrative_summary: Optional[str] = Field(
        description="A conversational summary of the findings, explaining trends or answering the direct question."
    )
    data_table: Optional[List[DynamicDataRow]] = Field(
        description="Use for detailed patient-level data extraction. Contains dynamic columns."
    )
    chart: Optional[ChartConfiguration] = Field(
        description="Use if the data can be visualized into a trend, comparison, or distribution."
    )
    all_citations: List[PageCitation] = Field(
        description="A master list of all unique pages used to generate this entire response."
    )

json_schema = ChartConfiguration.model_json_schema()
print(
    {
        "type": "json_schema",
        "json_schema": {
            "name": json_schema["title"],
            "strict": True,
            "schema": json_schema
        }
    }
)