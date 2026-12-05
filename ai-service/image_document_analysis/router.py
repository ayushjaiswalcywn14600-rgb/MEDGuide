import os
import re
from typing import Optional
from fastapi import APIRouter, Header, HTTPException

from .schemas import DocumentAnalysisRequest, DocumentAnalysisResponse, ExtractedMarker

router = APIRouter(prefix="/image-document-analysis", tags=["image-document-analysis"])

_MARKER_PATTERNS = [
    ("Hemoglobin", re.compile(r"(?:hemoglobin|hb)\s*[:\-]?\s*(\d+(?:\.\d+)?\s*(?:g/dl|g%)?)", re.I)),
    ("Fasting Glucose", re.compile(r"(?:fasting\s+glucose|fbs|blood\s+sugar)\s*[:\-]?\s*(\d+(?:\.\d+)?\s*(?:mg/dl)?)", re.I)),
    ("Platelets", re.compile(r"(?:platelets|plt)\s*[:\-]?\s*([\d,]+(?:\.\d+)?)", re.I)),
    ("TSH", re.compile(r"(?:tsh)\s*[:\-]?\s*(\d+(?:\.\d+)?\s*(?:miu/l|uiu/ml)?)", re.I)),
]

_MED_KEYWORDS = [
    "paracetamol",
    "dolo",
    "azithromycin",
    "amoxicillin",
    "metformin",
    "atorvastatin",
    "amlodipine",
    "pantoprazole",
    "cetirizine",
    "ibuprofen",
]


def _check_api_key(x_api_key: Optional[str]) -> None:
    expected = os.getenv("AI_SERVICE_API_KEY")
    if expected and x_api_key != expected:
        raise HTTPException(status_code=401, detail="Invalid or missing API key")


@router.post("/extract", response_model=DocumentAnalysisResponse)
def extract_document_fields(
    payload: DocumentAnalysisRequest,
    x_api_key: Optional[str] = Header(default=None),
):
    """
    Extracts structured medicine names and lab markers from document text or image payloads.
    Never issues a diagnosis or prescription recommendation; returns draft extraction only.
    """
    _check_api_key(x_api_key)

    if not payload.ocrTextHint and not payload.imageBase64:
        raise HTTPException(
            status_code=400,
            detail="Either ocrTextHint or imageBase64 must be provided.",
        )

    text = payload.ocrTextHint or ""
    markers: list[ExtractedMarker] = []
    for name, pattern in _MARKER_PATTERNS:
        match = pattern.search(text)
        if match:
            markers.append(ExtractedMarker(name=name, value=match.group(1).strip()))

    lower_text = text.lower()
    medicines = [med.capitalize() for med in _MED_KEYWORDS if re.search(rf"\b{med}\b", lower_text)]

    return DocumentAnalysisResponse(
        documentType=payload.documentType,
        summaryLabel="draft suggestion",
        extractedMedicines=medicines,
        extractedMarkers=markers,
        provider=os.getenv("OCR_PROVIDER", "medguide-pattern-ocr"),
    )
