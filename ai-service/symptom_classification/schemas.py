from typing import Optional
from pydantic import BaseModel, Field


class TriageAnswers(BaseModel):
    condition: str
    ageGroup: str
    durationDays: float = Field(..., ge=0)
    severity: int = Field(..., ge=1, le=10)
    flags: list[str] = []
    chronicConditions: list[str] = []
    currentMedicines: list[str] = []
    temperatureC: Optional[float] = None
    freeTextSummary: Optional[str] = Field(default=None, max_length=3000)


class FreeTextIntakeRequest(BaseModel):
    text: str = Field(..., min_length=2, max_length=3000)
    ageGroup: str = "adult_18_59y"
    language: str = "auto"


class TriageSuggestionResponse(BaseModel):
    level: str
    ruleLevel: str
    aiSuggestedLevel: str
    escalatedByAi: bool
    shortCircuited: bool
    reasons: list[str]
    outputLabel: str = "draft suggestion"
    disclaimer: str
    emergencyNumbers: dict[str, str] = {"national": "112", "ambulance": "108"}
    mentalHealthHelpline: Optional[dict[str, str]] = None
    note: str
