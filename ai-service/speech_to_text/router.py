import os
from typing import Optional
from fastapi import APIRouter, File, Form, Header, HTTPException, UploadFile

from language_detection.router import detect_language_text
from .schemas import SpeechTranscribeJsonRequest, SpeechTranscribeResponse

router = APIRouter(prefix="/speech-to-text", tags=["speech-to-text"])

ALLOWED_AUDIO_MIME_TYPES = {
    "audio/wav",
    "audio/x-wav",
    "audio/mpeg",
    "audio/mp3",
    "audio/mp4",
    "audio/m4a",
    "audio/ogg",
    "audio/webm",
}


def _check_api_key(x_api_key: Optional[str]) -> None:
    expected = os.getenv("AI_SERVICE_API_KEY")
    if expected and x_api_key != expected:
        raise HTTPException(status_code=401, detail="Invalid or missing API key")


@router.post("/transcribe", response_model=SpeechTranscribeResponse)
def transcribe_json(
    payload: SpeechTranscribeJsonRequest,
    x_api_key: Optional[str] = Header(default=None),
):
    """
    Accepts base64 audio or structured test payloads.
    Pluggable adapter hook for Whisper / Sarvam AI / Bhashini ASR in production.
    """
    _check_api_key(x_api_key)

    if not payload.audioBase64 and not payload.mockTranscript:
        raise HTTPException(
            status_code=400,
            detail="Either audioBase64 or mockTranscript must be provided.",
        )

    transcript = (
        payload.mockTranscript.strip()
        if payload.mockTranscript
        else "[ASR draft: audio received; configure WHISPER_API_KEY or BHASHINI_API_KEY for live transcription]"
    )
    lang_info = detect_language_text(transcript)

    return SpeechTranscribeResponse(
        transcript=transcript,
        detectedLanguage=(
            payload.languageHint
            if payload.languageHint and payload.languageHint != "auto"
            else lang_info.languageCode
        ),
        confidence=0.88 if payload.mockTranscript else 0.5,
        provider=os.getenv("ASR_PROVIDER", "local-mock-asr"),
    )


@router.post("/transcribe-file", response_model=SpeechTranscribeResponse)
async def transcribe_file(
    file: UploadFile = File(...),
    languageHint: Optional[str] = Form(default="auto"),
    x_api_key: Optional[str] = Header(default=None),
):
    _check_api_key(x_api_key)
    if file.content_type and file.content_type not in ALLOWED_AUDIO_MIME_TYPES:
        raise HTTPException(status_code=400, detail=f"Unsupported audio format: {file.content_type}")

    content = await file.read()
    if len(content) == 0:
        raise HTTPException(status_code=400, detail="Audio file is empty")
    if len(content) > 15 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Audio file exceeds 15MB limit")

    transcript = f"[ASR draft for {file.filename or 'audio'} ({len(content)} bytes); configure ASR provider for live speech]"
    return SpeechTranscribeResponse(
        transcript=transcript,
        detectedLanguage=languageHint or "en",
        confidence=0.5,
        provider=os.getenv("ASR_PROVIDER", "local-mock-asr"),
    )
