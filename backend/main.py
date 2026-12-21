import logging
import os

import httpx
from fastapi import Depends, FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

log = logging.getLogger("atlas")

SUPABASE_URL = os.environ.get("SUPABASE_URL", "").rstrip("/")
SUPABASE_KEY = os.environ.get("SUPABASE_PUBLISHABLE_KEY", "")
GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY", "")
GEMINI_MODEL = os.environ.get("GEMINI_MODEL", "gemini-2.5-flash-lite")
ALLOWED_ORIGINS = [
    o.strip()
    for o in os.environ.get(
        "ALLOWED_ORIGINS", "https://diluka-ui.github.io,http://localhost:8158,http://127.0.0.1:8158"
    ).split(",")
    if o.strip()
]

app = FastAPI(title="PROJECT-ATLAS API", version="0.2.1")

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_methods=["GET", "POST"],
    allow_headers=["Authorization", "Content-Type"],
)


class SummarizeRequest(BaseModel):
    text: str = Field(min_length=1, max_length=20000)
    language: str = "en"


async def current_user(authorization: str = Header(default="")):
    """Verify the Supabase login token by asking Supabase Auth."""
    if not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=401, detail="Missing token")
    token = authorization[7:]
    async with httpx.AsyncClient(timeout=15) as client:
        r = await client.get(
            f"{SUPABASE_URL}/auth/v1/user",
            headers={"Authorization": f"Bearer {token}", "apikey": SUPABASE_KEY},
        )
    if r.status_code != 200:
        raise HTTPException(status_code=401, detail="Invalid token")
    return r.json()


@app.get("/health")
def health():
    return {
        "status": "ok",
        "service": "PROJECT-ATLAS",
        "model": GEMINI_MODEL,
        "gemini_key_set": bool(GEMINI_API_KEY),
    }


@app.post("/summarize")
async def summarize(body: SummarizeRequest, user=Depends(current_user)):
    if not GEMINI_API_KEY:
        raise HTTPException(status_code=500, detail="GEMINI_API_KEY is not set on the server")

    lang = "Sinhala" if body.language == "si" else "English"
    prompt = (
        f"Summarize the following notes briefly in {lang}. "
        "Use short bullet points.\n\n" + body.text
    )
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{GEMINI_MODEL}:generateContent"
    try:
        async with httpx.AsyncClient(timeout=60) as client:
            r = await client.post(
                url,
                headers={"x-goog-api-key": GEMINI_API_KEY},
                json={"contents": [{"parts": [{"text": prompt}]}]},
            )
    except httpx.HTTPError as e:
        log.error("Gemini request failed: %s", type(e).__name__)
        raise HTTPException(status_code=502, detail="Could not reach Gemini: " + type(e).__name__)

    if r.status_code != 200:
        # Google's error message never contains our key; safe to show for debugging.
        try:
            msg = r.json().get("error", {}).get("message", "")
        except ValueError:
            msg = ""
        msg = msg[:300]
        log.error("Gemini HTTP %s: %s", r.status_code, msg)
        raise HTTPException(status_code=502, detail=f"Gemini {r.status_code}: {msg}")

    try:
        summary = r.json()["candidates"][0]["content"]["parts"][0]["text"]
    except (KeyError, IndexError, ValueError):
        raise HTTPException(status_code=502, detail="AI returned no result")
    return {"summary": summary}
