import re
from typing import Optional
from fastapi import APIRouter, Header, HTTPException
import os

from .schemas import LanguageDetectRequest, LanguageDetectResponse

router = APIRouter(prefix="/language-detection", tags=["language-detection"])

_HINGLISH_MARKERS = {
    "bukhar",
    "dard",
    "sar",
    "pet",
    "khansi",
    "ulti",
    "dast",
    "chakkar",
    "saans",
    "seene",
    "behoshi",
    "khoon",
    "sujan",
    "khujli",
    "tabiyat",
    "bahut",
    "jyada",
    "din",
    "se",
    "hai",
    "ho",
    "raha",
    "rahi",
    "mujhe",
    "mera",
    "meri",
}

_SCRIPT_RANGES = [
    ("hi", "Hindi", "Devanagari", re.compile(r"[\u0900-\u097F]")),
    ("bn", "Bengali", "Bengali", re.compile(r"[\u0980-\u09FF]")),
    ("ta", "Tamil", "Tamil", re.compile(r"[\u0B80-\u0BFF]")),
    ("te", "Telugu", "Telugu", re.compile(r"[\u0C00-\u0C7F]")),
    ("kn", "Kannada", "Kannada", re.compile(r"[\u0C80-\u0CFF]")),
    ("ml", "Malayalam", "Malayalam", re.compile(r"[\u0D00-\u0D7F]")),
    ("gu", "Gujarati", "Gujarati", re.compile(r"[\u0A80-\u0AFF]")),
    ("pa", "Punjabi", "Gurmukhi", re.compile(r"[\u0A00-\u0A7F]")),
]


def _check_api_key(x_api_key: Optional[str]) -> None:
    expected = os.getenv("AI_SERVICE_API_KEY")
    if expected and x_api_key != expected:
        raise HTTPException(status_code=401, detail="Invalid or missing API key")


def detect_language_text(text: str) -> LanguageDetectResponse:
    cleaned = text.strip()
    for code, name, script, pattern in _SCRIPT_RANGES:
        matches = pattern.findall(cleaned)
        if matches:
            ratio = min(0.99, round(0.75 + (len(matches) / max(len(cleaned), 1)) * 0.24, 2))
            return LanguageDetectResponse(
                languageCode=code,
                languageName=name,
                script=script,
                confidence=ratio,
                isHinglish=False,
            )

    tokens = set(re.findall(r"[a-zA-Z]+", cleaned.lower()))
    hinglish_hits = tokens.intersection(_HINGLISH_MARKERS)
    if len(hinglish_hits) >= 2 or (len(tokens) <= 4 and len(hinglish_hits) >= 1):
        return LanguageDetectResponse(
            languageCode="hi-Latn",
            languageName="Hinglish",
            script="Latin",
            confidence=0.84,
            isHinglish=True,
        )

    return LanguageDetectResponse(
        languageCode="en",
        languageName="English",
        script="Latin",
        confidence=0.92,
        isHinglish=False,
    )


@router.post("/detect", response_model=LanguageDetectResponse)
def detect_language(
    payload: LanguageDetectRequest,
    x_api_key: Optional[str] = Header(default=None),
):
    _check_api_key(x_api_key)
    return detect_language_text(payload.text)
