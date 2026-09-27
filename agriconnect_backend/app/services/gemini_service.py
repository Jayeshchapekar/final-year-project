"""
AgriConnect — Google Gemini AI Integration Service
Provides GenAI capabilities for:
1. AgriBot Kisan Sahayak (General agronomy, pest control, weather advisory)
2. AI Crop Doctor (Computer Vision & heuristic disease diagnosis with remedies)
"""
import json
import logging
import base64
from typing import Optional, Dict, Any
import httpx

from app.core.config import settings

logger = logging.getLogger(__name__)

GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta/models"
DEFAULT_MODEL = "gemini-flash-lite-latest"
TIMEOUT_SECONDS = 45.0


def _get_api_url(model: str = DEFAULT_MODEL) -> str:
    return f"{GEMINI_API_BASE}/{model}:generateContent?key={settings.GEMINI_API_KEY}"


def ask_farming_expert(message: str) -> Optional[str]:
    """
    Queries Gemini as an Indian agricultural expert (Kisan Sahayak).
    Answers queries in the farmer's language (Hindi, Hinglish, English, etc.)
    with actionable agronomy, fertilizer, pest control, or crop advisory.
    Returns None if Gemini is disabled or fails, allowing seamless fallback.
    """
    if not settings.GEMINI_API_KEY or not settings.GEMINI_API_KEY.strip():
        logger.warning("GEMINI_API_KEY not set. Skipping Gemini advisory.")
        return None

    system_instruction = (
        "You are AgriConnect Kisan Sahayak, an expert agricultural AI assistant designed to help Indian farmers. "
        "Provide practical, accurate, and actionable farming advice (such as pest control, organic remedies, "
        "fertilizer doses, irrigation tips, or government schemes like PM-Kisan). "
        "Reply naturally in the same language or dialect as the user's message (Hindi, Hinglish, Marathi, or English). "
        "Keep answers concise (2 to 4 sentences or bullet points) and farmer-friendly."
    )

    payload = {
        "systemInstruction": {
            "parts": [{"text": system_instruction}]
        },
        "contents": [
            {
                "role": "user",
                "parts": [{"text": message}]
            }
        ],
        "generationConfig": {
            "temperature": 0.4,
            "maxOutputTokens": 350
        }
    }

    try:
        url = _get_api_url()
        with httpx.Client(timeout=TIMEOUT_SECONDS) as client:
            resp = client.post(url, json=payload)
            if resp.status_code == 200:
                data = resp.json()
                candidates = data.get("candidates", [])
                if candidates and "content" in candidates[0]:
                    parts = candidates[0]["content"].get("parts", [])
                    if parts and "text" in parts[0]:
                        return parts[0]["text"].strip()
            elif resp.status_code == 429:
                logger.warning("Gemini AI rate limit / quota reached (status 429). Falling back to rule-based agricultural advisor.")
                return None
            else:
                logger.error(f"Gemini API returned status {resp.status_code}: {resp.text[:200]}")
    except Exception as e:
        logger.error(f"Gemini chat request failed: {e}")

    return None


def diagnose_crop_disease(
    crop_name: Optional[str] = None,
    symptoms: Optional[str] = None,
    image_url: Optional[str] = None
) -> Optional[Dict[str, Any]]:
    """
    Uses Gemini Multimodal / Vision to diagnose leaf disease and recommend remedies.
    Returns structured JSON with disease name, severity, confidence, organic & chemical remedies.
    Returns None if Gemini is unavailable.
    """
    if not settings.GEMINI_API_KEY or not settings.GEMINI_API_KEY.strip():
        return None

    parts = []

    # If image URL provided, attempt to download and pass as base64 inlineData
    if image_url and image_url.startswith("http"):
        try:
            with httpx.Client(timeout=8.0) as img_client:
                img_resp = img_client.get(image_url)
                if img_resp.status_code == 200:
                    content_type = img_resp.headers.get("content-type", "image/jpeg")
                    # Normalize mime type
                    if "png" in content_type:
                        mime_type = "image/png"
                    elif "webp" in content_type:
                        mime_type = "image/webp"
                    else:
                        mime_type = "image/jpeg"
                    
                    b64_data = base64.b64encode(img_resp.content).decode("utf-8")
                    parts.append({
                        "inlineData": {
                            "mimeType": mime_type,
                            "data": b64_data
                        }
                    })
        except Exception as e:
            logger.warning(f"Could not download image for Gemini vision analysis: {e}")

    prompt_text = (
        "You are an expert plant pathologist and agronomist. "
        f"Crop: {crop_name or 'Unspecified plant'}\n"
        f"Symptoms described by farmer: {symptoms or 'Visual inspection from image'}\n\n"
        "Diagnose this plant issue. Respond ONLY with a valid JSON object strictly matching this schema with no extra markdown formatting:\n"
        "{\n"
        '  "disease_name": "Common name of the disease or deficiency",\n'
        '  "scientific_name": "Causal organism / pathogen (or Physiological if abiotic)",\n'
        '  "confidence": 93.5,\n'
        '  "severity": "LOW" | "MEDIUM" | "HIGH" | "CRITICAL",\n'
        '  "symptoms": "Detailed diagnosis of visible symptoms",\n'
        '  "organic_remedy": "Step-by-step organic / natural remedy (e.g., Neem oil, Trichoderma)",\n'
        '  "chemical_remedy": "Recommended chemical fungicide/insecticide with active ingredient and dosage",\n'
        '  "preventive_measures": "Agronomic practices to prevent recurrence"\n'
        "}"
    )
    parts.append({"text": prompt_text})

    payload = {
        "contents": [{"role": "user", "parts": parts}],
        "generationConfig": {
            "temperature": 0.2,
            "maxOutputTokens": 600,
            "responseMimeType": "application/json"
        }
    }

    try:
        url = _get_api_url()
        with httpx.Client(timeout=TIMEOUT_SECONDS) as client:
            resp = client.post(url, json=payload)
            if resp.status_code == 200:
                data = resp.json()
                candidates = data.get("candidates", [])
                if candidates and "content" in candidates[0]:
                    res_parts = candidates[0]["content"].get("parts", [])
                    if res_parts and "text" in res_parts[0]:
                        raw_json = res_parts[0]["text"].strip()
                        # Strip markdown fences if present
                        if raw_json.startswith("```"):
                            lines = raw_json.split("\n")
                            raw_json = "\n".join(lines[1:-1] if lines[-1].startswith("```") else lines[1:])
                        parsed = json.loads(raw_json)
                        return parsed
            elif resp.status_code == 429:
                logger.warning("Gemini Vision AI quota reached (status 429). Falling back to local crop pathology database.")
                return None
            else:
                logger.error(f"Gemini disease diagnosis failed with status {resp.status_code}: {resp.text[:200]}")
    except Exception as e:
        logger.error(f"Gemini crop diagnosis exception: {e}")

    return None
