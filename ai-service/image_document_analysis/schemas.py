from typing import Optional
from pydantic import BaseModel, Field


class DocumentAnalysisRequest(BaseModel):
    documentType: str = Field(
        default="lab_report",
        pattern="^(lab_report|prescription|discharge_summary|other)$",
    )
    ocrTextHint: Optional[str] = Field(default=None, max_length=10000)
    imageBase64: Optional[str] = None


class ExtractedMarker(BaseModel):
    name: str
    value: str
    flag: Optional[str] = None


class DocumentAnalysisResponse(BaseModel):
    documentType: str
    summaryLabel: str = "draft suggestion"
    extractedMedicines: list[str]
    extractedMarkers: list[ExtractedMarker]
    disclaimer: str = (
        "Automated document extraction is a draft suggestion only and is NOT a medical diagnosis. "
        "Verify all readings and medicines with a qualified doctor or pharmacist."
    )
    provider: str
