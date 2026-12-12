import os
import re
from typing import Optional
from fastapi import APIRouter, Header, HTTPException

from language_detection.router import detect_language_text
from .schemas import TranslationRequest, TranslationResponse

router = APIRouter(prefix="/translation", tags=["translation"])

_EN_TO_HI_GLOSSARY = {
    "fever": "बुखार",
    "headache": "सिरदर्द",
    "chest pain": "सीने में दर्द",
    "breathing difficulty": "सांस लेने में तकलीफ",
    "stomach pain": "पेट दर्द",
    "vomiting": "उल्टी",
    "diarrhea": "दस्त",
    "cough": "खांसी",
    "allergy": "एलर्जी",
    "doctor": "डॉक्टर",
    "emergency": "आपातकाल",
    "call emergency services immediately": "तुरंत आपातकालीन सेवाओं को कॉल करें",
    "this is not a final medical diagnosis": "यह अंतिम चिकित्सा निदान नहीं है",
}

_HI_TO_EN_GLOSSARY = {v: k for k, v in _EN_TO_HI_GLOSSARY.items()}
_HINGLISH_TO_EN = {
    "bukhar": "fever",
    "sar dard": "headache",
    "seene mein dard": "chest pain",
    "saans lene mein dikkat": "breathing difficulty",
    "pet dard": "stomach pain",
    "ulti": "vomiting",
    "dast": "diarrhea",
    "khansi": "cough",
}


def _check_api_key(x_api_key: Optional[str]) -> None:
    expected = os.getenv("AI_SERVICE_API_KEY")
    if expected and x_api_key != expected:
        raise HTTPException(status_code=401, detail="Invalid or missing API key")


def _translate_glossary(text: str, source_lang: str, target_lang: str) -> str:
    result = text
    if target_lang.startswith("hi") and not source_lang.startswith("hi"):
        for en_term, hi_term in sorted(_EN_TO_HI_GLOSSARY.items(), key=lambda x: -len(x[0])):
            result = re.sub(rf"\b{re.escape(en_term)}\b", hi_term, result, flags=re.IGNORECASE)
    elif target_lang.startswith("en"):
        for hi_term, en_term in _HI_TO_EN_GLOSSARY.items():
            result = result.replace(hi_term, en_term)
        for hg_term, en_term in sorted(_HINGLISH_TO_EN.items(), key=lambda x: -len(x[0])):
            result = re.sub(rf"\b{re.escape(hg_term)}\b", en_term, result, flags=re.IGNORECASE)
    return result


@router.post("/translate", response_model=TranslationResponse)
def translate_text(
    payload: TranslationRequest,
    x_api_key: Optional[str] = Header(default=None),
):
    _check_api_key(x_api_key)

    detected = (
        detect_language_text(payload.text).languageCode
        if payload.sourceLanguage == "auto"
        else payload.sourceLanguage
    )
    translated = _translate_glossary(payload.text, detected, payload.targetLanguage)

    # Preserve Indian emergency numbers intact
    emergency_nums = [num for num in ("112", "108", "14416", "1-800-891-4416") if num in payload.text]

    return TranslationResponse(
        originalText=payload.text,
        translatedText=translated,
        sourceLanguage=detected,
        targetLanguage=payload.targetLanguage,
        preservedEmergencyNumbers=emergency_nums,
        provider=os.getenv("TRANSLATION_PROVIDER", "medguide-glossary-adapter"),
    )
