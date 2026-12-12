"""
MEDGUIDE AI microservice.

Every request that involves triage MUST pass through
safety_red_flag_rules.rules.evaluate_triage BEFORE any classification model
runs. If that returns RED, we short-circuit and never touch the ML model —
this keeps emergency responses fast and removes any chance of an ML model
talking someone out of a genuine emergency.
"""

import os
from typing import Optional

from fastapi import FastAPI, Header, HTTPException

from image_document_analysis.router import router as image_document_analysis_router
from language_detection.router import router as language_detection_router
from safety_red_flag_rules.rules import evaluate_triage
from speech_to_text.router import router as speech_to_text_router
from symptom_classification.router import router as symptom_classification_router
from symptom_classification.schemas import TriageAnswers
from translation.router import router as translation_router

app = FastAPI(title="MEDGUIDE AI Service", version="0.2.0")


def _check_api_key(x_api_key: Optional[str]) -> None:
    expected = os.getenv("AI_SERVICE_API_KEY")
    if expected and x_api_key != expected:
        raise HTTPException(status_code=401, detail="Invalid or missing API key")


@app.get("/health")
def health():
    return {"status": "ok", "service": "medguide-ai-service", "version": "0.2.0"}


@app.post("/triage/rule-check")
def rule_check(answers: TriageAnswers, x_api_key: Optional[str] = Header(default=None)):
    """
    Mirrors the Node.js rule engine (backend/triage-engine/rules.js).
    Always runs BEFORE any AI classification call.
    """
    _check_api_key(x_api_key)
    return evaluate_triage(answers.model_dump())


# Wire up domain sub-routers
app.include_router(language_detection_router)
app.include_router(speech_to_text_router)
app.include_router(translation_router)
app.include_router(image_document_analysis_router)
app.include_router(symptom_classification_router)
