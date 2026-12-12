from pydantic import BaseModel, Field


class LanguageDetectRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=5000)


class LanguageDetectResponse(BaseModel):
    languageCode: str
    languageName: str
    script: str
    confidence: float
    isHinglish: bool = False
