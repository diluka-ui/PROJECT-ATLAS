import logging
import os

import httpx
from fastapi import BackgroundTasks, Depends, FastAPI, Header, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

import devices
from ratelimit import RateLimiter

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

# Rate limits (per logged-in user). Override on Render with env vars.
SUMMARIZE_PER_HOUR = int(os.environ.get("SUMMARIZE_PER_HOUR", "10"))
SUMMARIZE_PER_DAY = int(os.environ.get("SUMMARIZE_PER_DAY", "30"))
summarize_limiter = RateLimiter([(SUMMARIZE_PER_HOUR, 3600), (SUMMARIZE_PER_DAY, 86400)])
device_limiter = RateLimiter([(30, 3600)])

# New-device alert emails (Resend HTTP API). Alerts stay off until the key is set.
RESEND_API_KEY = os.environ.get("RESEND_API_KEY", "")
ALERT_FROM = os.environ.get("ALERT_FROM", "PROJECT-ATLAS <onboarding@resend.dev>")

app = FastAPI(title="PROJECT-ATLAS API", version="0.3.0")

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


async def ai_quota(authorization: str, consume: bool) -> bool:
    """Check (or count) this user's monthly AI quota. The database enforces the plan limit."""
    try:
        async with httpx.AsyncClient(timeout=15) as client:
            r = await client.post(
                f"{SUPABASE_URL}/rest/v1/rpc/ai_quota",
                headers={"Authorization": f"Bearer {authorization[7:]}", "apikey": SUPABASE_KEY},
                json={"p_consume": consume},
            )
        if r.status_code == 200:
            return r.json() is True
        log.error("Quota check HTTP %s", r.status_code)
    except (httpx.HTTPError, ValueError) as e:
        log.error("Quota check failed: %s", type(e).__name__)
    raise HTTPException(status_code=503, detail="Could not check your AI quota. Please try again.")


@app.get("/health")
def health():
    return {
        "status": "ok",
        "service": "PROJECT-ATLAS",
        "model": GEMINI_MODEL,
        "gemini_key_set": bool(GEMINI_API_KEY),
        "device_alerts_enabled": bool(RESEND_API_KEY),
    }


@app.post("/summarize")
async def summarize(
    body: SummarizeRequest,
    authorization: str = Header(default=""),
    user=Depends(current_user),
):
    if not GEMINI_API_KEY:
        raise HTTPException(status_code=500, detail="GEMINI_API_KEY is not set on the server")

    allowed, retry = summarize_limiter.check(user["id"])
    if not allowed:
        minutes = max(1, (retry + 59) // 60)
        raise HTTPException(
            status_code=429,
            detail=f"Too many AI requests. Please try again in about {minutes} minute(s).",
            headers={"Retry-After": str(retry)},
        )

    if not await ai_quota(authorization, False):
        raise HTTPException(status_code=429, detail="You have used all AI requests for this month.")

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
    try:
        await ai_quota(authorization, True)
    except HTTPException:
        pass  # Already logged; do not lose a summary the user waited for.
    return {"summary": summary}


class DeviceRequest(BaseModel):
    device_id: str = Field(min_length=8, max_length=64, pattern=r"^[A-Za-z0-9-]+$")
    label: str = Field(default="Unknown device", max_length=200)


async def _send_device_alert(to_email: str, label: str, ip: str):
    subject, text = devices.build_alert(label, ip)
    try:
        async with httpx.AsyncClient(timeout=15) as client:
            ok = await devices.send_email(client, RESEND_API_KEY, ALERT_FROM, to_email, subject, text)
        if not ok:
            log.error("Device alert email was not accepted by the provider")
    except httpx.HTTPError as e:
        log.error("Device alert email failed: %s", type(e).__name__)


@app.post("/device/register")
async def device_register(
    body: DeviceRequest,
    request: Request,
    background: BackgroundTasks,
    authorization: str = Header(default=""),
    user=Depends(current_user),
):
    allowed, retry = device_limiter.check(user["id"])
    if not allowed:
        raise HTTPException(status_code=429, detail="Too many requests", headers={"Retry-After": str(retry)})

    label = devices.clean_label(body.label)
    token = authorization[7:]
    async with httpx.AsyncClient(timeout=15) as client:
        result = await devices.register(
            client, SUPABASE_URL, SUPABASE_KEY, token, user["id"], body.device_id, label
        )
    if result["status"] != "ok":
        raise HTTPException(status_code=502, detail="Could not save device")

    queued = False
    if result["alert"] and RESEND_API_KEY and user.get("email"):
        ip = (request.headers.get("x-forwarded-for", "").split(",")[0].strip()
              or (request.client.host if request.client else ""))
        background.add_task(_send_device_alert, user["email"], label, ip)
        queued = True

    return {"new": result["new"], "alert_queued": queued}
