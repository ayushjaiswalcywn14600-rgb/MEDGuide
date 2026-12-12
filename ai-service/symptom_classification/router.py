import os
import re
from typing import Optional
from fastapi import APIRouter, Header, HTTPException

from language_detection.router import detect_language_text
from safety_red_flag_rules.rules import TriageLevel, evaluate_triage
from .schemas import FreeTextIntakeRequest, TriageAnswers, TriageSuggestionResponse

router = APIRouter(prefix="/symptom-classification", tags=["symptom-classification"])

_LEVEL_ORDER = {
    TriageLevel.GREEN.value: 0,
    TriageLevel.YELLOW.value: 1,
    TriageLevel.RED.value: 2,
}

_FREE_TEXT_SELF_HARM_PATTERNS = [
    re.compile(r"\b(suicide|suicidal|kill myself|end my life|self[- ]harm|hurt myself)\b", re.I),
    re.compile(r"(आत्महत्या|खुद को नुकसान|मरना चाहता|मरना चाहती)"),
]

_FREE_TEXT_RED_PATTERNS = [
    (re.compile(r"\b(chest pain|crushing chest|pain in chest|seene mein dard)\b", re.I), "chest_pain"),
    (
        re.compile(r"\b(can't breathe|cannot breathe|shortness of breath|breathing difficulty|saans lene)\b", re.I),
        "breathing_difficulty",
    ),
    (re.compile(r"\b(unconscious|passed out|fainted|unresponsive|behosh)\b", re.I), "unconsciousness"),
    (re.compile(r"\b(stroke|facial droop|slurred speech|one[- ]sided weakness)\b", re.I), "stroke_symptoms"),
    (re.compile(r"\b(heavy bleeding|severe bleeding|coughing blood|vomiting blood)\b", re.I), "severe_bleeding"),
    (re.compile(r"\b(seizure|fits|convulsion)\b", re.I), "seizure"),
]

_FREE_TEXT_YELLOW_KEYWORDS = (
    "high fever",
    "persistent",
    "worsening",
    "dizzy",
    "dehydrated",
    "infection",
    "3 days",
    "4 days",
    "5 days",
    "chronic",
    "diabetic",
    "pregnant",
)


def _check_api_key(x_api_key: Optional[str]) -> None:
    expected = os.getenv("AI_SERVICE_API_KEY")
    if expected and x_api_key != expected:
        raise HTTPException(status_code=401, detail="Invalid or missing API key")


def _self_harm_helpline_block() -> dict[str, str]:
    return {
        "name": "Tele-MANAS: National Tele Mental Health Programme of India",
        "helpline": os.getenv("TELE_MANAS_HELPLINE", "14416"),
        "tollFree": "1-800-891-4416",
        "emergencyNumber": os.getenv("NATIONAL_EMERGENCY_NUMBER", "112"),
        "immediateAction": "Please call 14416 or 112 right now for free, confidential 24x7 support.",
    }


def _reconcile_escalate_only(rule_level: str, ai_level: str) -> tuple[str, bool]:
    """
    Enforce NON-NEGOTIABLE SAFETY RULE #2:
    AI can ONLY escalate (GREEN->YELLOW->RED), NEVER downgrade.
    """
    if _LEVEL_ORDER.get(ai_level, 0) > _LEVEL_ORDER.get(rule_level, 0):
        return ai_level, True
    return rule_level, False


def _secondary_classifier_draft(answers: TriageAnswers, rule_level: str) -> tuple[str, list[str]]:
    """
    Secondary risk-escalation heuristic / LLM hook.
    Only ever runs when rule_level != RED. Can only suggest escalation, never diagnosis or prescriptions.
    """
    notes: list[str] = []
    suggested = rule_level
    text = (answers.freeTextSummary or "").lower()

    # Escalate to RED if free text reveals an unflagged emergency phrase
    for pattern, flag_name in _FREE_TEXT_RED_PATTERNS:
        if pattern.search(text):
            suggested = TriageLevel.RED.value
            notes.append(f"Free-text classifier draft detected urgent indicator: {flag_name}")
            return suggested, notes

    # Escalate GREEN -> YELLOW if compounding risk factors exist
    if rule_level == TriageLevel.GREEN.value:
        has_yellow_text = any(kw in text for kw in _FREE_TEXT_YELLOW_KEYWORDS)
        has_comorbidity = len(answers.chronicConditions) > 0 and answers.severity >= 4
        if has_yellow_text or has_comorbidity or (answers.ageGroup == "senior_60plus" and answers.severity >= 4):
            suggested = TriageLevel.YELLOW.value
            notes.append("Draft care-navigation suggestion: recommend timely doctor consultation based on context.")

    return suggested, notes


@router.post("/suggest", response_model=TriageSuggestionResponse)
def suggest_triage_level(
    answers: TriageAnswers,
    x_api_key: Optional[str] = Header(default=None),
):
    """
    1. Run deterministic rule engine FIRST.
    2. If RED -> short-circuit immediately; zero AI model calls.
    3. If GREEN/YELLOW -> run secondary classifier draft; enforce escalate-only reconciliation.
    4. Return response strictly labeled as 'draft suggestion', never a diagnosis.
    """
    _check_api_key(x_api_key)

    rule_result = evaluate_triage(answers.model_dump())
    rule_level = rule_result["level"]
    flags = set(answers.flags or [])

    self_harm_flagged = bool(
        {"suicidal_intent", "self_harm_intent", "plan_or_means_for_self_harm"}.intersection(flags)
    )
    helpline = _self_harm_helpline_block() if self_harm_flagged else None

    if rule_level == TriageLevel.RED.value:
        return TriageSuggestionResponse(
            level=TriageLevel.RED.value,
            ruleLevel=rule_level,
            aiSuggestedLevel=TriageLevel.RED.value,
            escalatedByAi=False,
            shortCircuited=True,
            reasons=rule_result["reasons"],
            outputLabel="draft suggestion",
            disclaimer=rule_result["disclaimer"],
            mentalHealthHelpline=helpline,
            note="Rule-based red flag triggered: AI model call skipped for emergency safety.",
        )

    ai_suggested_level, ai_reasons = _secondary_classifier_draft(answers, rule_level)
    final_level, escalated = _reconcile_escalate_only(rule_level, ai_suggested_level)
    combined_reasons = list(rule_result["reasons"]) + (ai_reasons if escalated else [])

    return TriageSuggestionResponse(
        level=final_level,
        ruleLevel=rule_level,
        aiSuggestedLevel=ai_suggested_level,
        escalatedByAi=escalated,
        shortCircuited=False,
        reasons=combined_reasons,
        outputLabel="draft suggestion",
        disclaimer=rule_result["disclaimer"],
        note=(
            "Escalated by draft care-navigation classifier (safety rules preserved)."
            if escalated
            else "Draft care-navigation suggestion matches deterministic rule-based level."
        ),
    )


@router.post("/free-text", response_model=TriageSuggestionResponse)
def classify_free_text(
    payload: FreeTextIntakeRequest,
    x_api_key: Optional[str] = Header(default=None),
):
    """
    Analyzes free-text symptom description. Checks self-harm and emergency patterns FIRST
    via deterministic rules before any draft classification.
    """
    _check_api_key(x_api_key)

    text = payload.text.strip()
    detected_flags: list[str] = []

    for pattern in _FREE_TEXT_SELF_HARM_PATTERNS:
        if pattern.search(text):
            detected_flags.append("suicidal_intent")
            break

    for pattern, flag_name in _FREE_TEXT_RED_PATTERNS:
        if pattern.search(text):
            detected_flags.append(flag_name)

    detected_lang = (
        detect_language_text(text).languageCode if payload.language == "auto" else payload.language
    )

    # Infer rough condition bucket for rule check
    lower = text.lower()
    condition = "stress_anxiety" if "suicidal_intent" in detected_flags else "fever"
    if any(w in lower for w in ("headache", "head pain", "migraine", "sar dard")):
        condition = "headache"
    elif any(w in lower for w in ("stomach", "abdomen", "pet dard")):
        condition = "stomach_pain"
    elif any(w in lower for w in ("cough", "cold", "khansi", "breath")):
        condition = "cough_cold"
    elif any(w in lower for w in ("vomit", "ulti")):
        condition = "vomiting"

    synthetic = TriageAnswers(
        condition=condition,
        ageGroup=payload.ageGroup,
        durationDays=1,
        severity=6 if detected_flags else 3,
        flags=detected_flags,
        freeTextSummary=text,
    )
    response = suggest_triage_level(synthetic, x_api_key=x_api_key)
    response.note = f"{response.note} (Detected language: {detected_lang})"
    return response
