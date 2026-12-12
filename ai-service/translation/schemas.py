from pydantic import BaseModel, Field


class TranslationRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=5000)
    sourceLanguage: str = Field(default="auto", max_length=16)
    targetLanguage: str = Field(..., min_length=2, max_length=16)


class TranslationResponse(BaseModel):
    originalText: str
    translatedText: str
    sourceLanguage: str
    targetLanguage: str
    preservedEmergencyNumbers: list[str]
    provider: str
