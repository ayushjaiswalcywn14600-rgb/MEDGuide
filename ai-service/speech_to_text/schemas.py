from typing import Optional
from pydantic import BaseModel, Field


class SpeechTranscribeJsonRequest(BaseModel):
    audioBase64: Optional[str] = None
    mockTranscript: Optional[str] = Field(
        default=None,
        description="Optional dev/test transcript fallback when audio binary is omitted.",
    )
    languageHint: Optional[str] = "auto"


class SpeechTranscribeResponse(BaseModel):
    transcript: str
    detectedLanguage: str
    confidence: float
    provider: str
    disclaimer: str = "Voice transcript is a draft assist and must be confirmed by the user."
