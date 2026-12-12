from fastapi.testclient import TestClient
from main import app
from symptom_classification.router import _reconcile_escalate_only

client = TestClient(app)


def test_health_endpoint():
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"


def test_api_key_enforcement(monkeypatch):
    monkeypatch.setenv("AI_SERVICE_API_KEY", "secret-test-key-32-chars-minimum-len")
    res = client.post(
        "/language-detection/detect",
        json={"text": "I have mild fever"},
    )
    assert res.status_code == 401

    res_ok = client.post(
        "/language-detection/detect",
        headers={"X-API-Key": "secret-test-key-32-chars-minimum-len"},
        json={"text": "I have mild fever"},
    )
    assert res_ok.status_code == 200


def test_language_detection_english_hindi_hinglish():
    en_res = client.post("/language-detection/detect", json={"text": "I have mild cough and cold"})
    assert en_res.status_code == 200
    assert en_res.json()["languageCode"] == "en"

    hi_res = client.post("/language-detection/detect", json={"text": "मुझे कल से बुखार और सिरदर्द है"})
    assert hi_res.status_code == 200
    assert hi_res.json()["languageCode"] == "hi"

    hg_res = client.post("/language-detection/detect", json={"text": "Mujhe kal se bukhar aur sar dard hai"})
    assert hg_res.status_code == 200
    assert hg_res.json()["isHinglish"] is True


def test_speech_to_text_transcribe():
    res = client.post(
        "/speech-to-text/transcribe",
        json={"mockTranscript": "Mujhe pet dard ho raha hai"},
    )
    assert res.status_code == 200
    body = res.json()
    assert "Mujhe pet dard" in body["transcript"]
    assert body["detectedLanguage"] == "hi-Latn"


def test_translation_preserves_emergency_numbers():
    res = client.post(
        "/translation/translate",
        json={
            "text": "If chest pain occurs, call emergency services immediately at 112 or 108.",
            "targetLanguage": "hi",
        },
    )
    assert res.status_code == 200
    body = res.json()
    assert "112" in body["preservedEmergencyNumbers"]
    assert "108" in body["preservedEmergencyNumbers"]
    assert "सीने में दर्द" in body["translatedText"]


def test_image_document_extraction_is_draft_non_diagnostic():
    res = client.post(
        "/image-document-analysis/extract",
        json={
            "documentType": "lab_report",
            "ocrTextHint": "Hemoglobin: 11.4 g/dL, Fasting Glucose: 108 mg/dL, Rx Paracetamol 650mg",
        },
    )
    assert res.status_code == 200
    body = res.json()
    assert body["summaryLabel"] == "draft suggestion"
    assert "NOT a medical diagnosis" in body["disclaimer"]
    assert "Paracetamol" in body["extractedMedicines"]
    assert any(m["name"] == "Hemoglobin" for m in body["extractedMarkers"])


def test_symptom_classification_red_short_circuits_without_ai():
    res = client.post(
        "/symptom-classification/suggest",
        json={
            "condition": "fever",
            "ageGroup": "adult_18_59y",
            "durationDays": 1,
            "severity": 4,
            "flags": ["chest_pain"],
            "freeTextSummary": "slight discomfort",
        },
    )
    assert res.status_code == 200
    body = res.json()
    assert body["level"] == "RED"
    assert body["shortCircuited"] is True
    assert body["outputLabel"] == "draft suggestion"


def test_symptom_classification_escalates_green_to_yellow_or_red():
    res = client.post(
        "/symptom-classification/suggest",
        json={
            "condition": "fever",
            "ageGroup": "senior_60plus",
            "durationDays": 1,
            "severity": 4,
            "flags": [],
            "chronicConditions": ["diabetes"],
            "freeTextSummary": "feeling very dizzy and dehydrated",
        },
    )
    assert res.status_code == 200
    body = res.json()
    assert body["ruleLevel"] == "YELLOW" or body["level"] == "YELLOW"
    assert body["outputLabel"] == "draft suggestion"


def test_free_text_self_harm_triggers_red_and_tele_manas():
    res = client.post(
        "/symptom-classification/free-text",
        json={"text": "I feel hopeless and thinking about self-harm"},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["level"] == "RED"
    assert body["mentalHealthHelpline"] is not None
    assert body["mentalHealthHelpline"]["helpline"] == "14416"
    assert body["mentalHealthHelpline"]["emergencyNumber"] == "112"


def test_reconcile_never_downgrades():
    assert _reconcile_escalate_only("RED", "GREEN") == ("RED", False)
    assert _reconcile_escalate_only("YELLOW", "GREEN") == ("YELLOW", False)
    assert _reconcile_escalate_only("GREEN", "YELLOW") == ("YELLOW", True)
    assert _reconcile_escalate_only("YELLOW", "RED") == ("RED", True)
