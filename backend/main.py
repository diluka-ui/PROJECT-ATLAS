import logging
import os
from typing import Optional

import httpx
from fastapi import BackgroundTasks, Depends, FastAPI, Header, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import PlainTextResponse
from pydantic import BaseModel, Field

from urllib.parse import parse_qs

import ai
import billing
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
translate_limiter = RateLimiter([(SUMMARIZE_PER_HOUR * 3, 3600), (SUMMARIZE_PER_DAY * 3, 86400)])
document_limiter = RateLimiter([(max(2, SUMMARIZE_PER_HOUR // 2), 3600), (max(4, SUMMARIZE_PER_DAY // 2), 86400)])
image_limiter = RateLimiter([(SUMMARIZE_PER_HOUR, 3600), (SUMMARIZE_PER_DAY, 86400)])
studio_limiter = RateLimiter([(SUMMARIZE_PER_HOUR * 3, 3600), (SUMMARIZE_PER_DAY * 3, 86400)])

# New-device alert emails (Resend HTTP API). Alerts stay off until the key is set.
RESEND_API_KEY = os.environ.get("RESEND_API_KEY", "")
ALERT_FROM = os.environ.get("ALERT_FROM", "PROJECT-ATLAS <onboarding@resend.dev>")

# PayHere billing. Everything stays off until all three secrets are set on Render.
# PAYHERE_SANDBOX defaults to true: no real money moves until you set it to false.
PAYHERE_MERCHANT_ID = os.environ.get("PAYHERE_MERCHANT_ID", "")
PAYHERE_MERCHANT_SECRET = os.environ.get("PAYHERE_MERCHANT_SECRET", "")
SUPABASE_SERVICE_KEY = os.environ.get("SUPABASE_SERVICE_KEY", "")
PAYHERE_SANDBOX = os.environ.get("PAYHERE_SANDBOX", "true").strip().lower() != "false"
SITE_URL = os.environ.get("SITE_URL", "https://diluka-ui.github.io/PROJECT-ATLAS/")
BACKEND_URL = os.environ.get("BACKEND_URL", "https://project-atlas-wniz.onrender.com").rstrip("/")
BILLING = (
    billing.Config(
        merchant_id=PAYHERE_MERCHANT_ID,
        merchant_secret=PAYHERE_MERCHANT_SECRET,
        sandbox=PAYHERE_SANDBOX,
        supabase_url=SUPABASE_URL,
        service_key=SUPABASE_SERVICE_KEY,
        notify_url=BACKEND_URL + "/billing/payhere/notify",
        return_url=SITE_URL + "?billing=return",
        cancel_url=SITE_URL + "?billing=cancel",
    )
    if PAYHERE_MERCHANT_ID and PAYHERE_MERCHANT_SECRET and SUPABASE_SERVICE_KEY
    else None
)
checkout_limiter = RateLimiter([(5, 3600)])

app = FastAPI(title="PROJECT-ATLAS API", version="0.7.0")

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


class TranslateRequest(BaseModel):
    text: str = Field(min_length=1, max_length=8000)
    source: str = "auto"
    target: str = "en"


class ImageTranslateRequest(BaseModel):
    image: str = Field(min_length=100, max_length=2_100_000)  # base64 of a JPEG/PNG/WebP, max ~1.5 MB decoded
    target: str = "en"


class DocumentTranslateRequest(BaseModel):
    pdf: Optional[str] = Field(default=None, max_length=4_100_000)  # base64, max 3 MB decoded
    text: Optional[str] = Field(default=None, max_length=ai.DOC_TEXT_MAX)
    target: str = "en"


class StudioRequest(BaseModel):
    text: str = Field(min_length=1, max_length=8000)
    task: str = "rewrite"
    tone: str = "neutral"
    language: str = "auto"


async def run_ai(prompt, limiter, user, authorization, image=None):
    """Shared flow for AI features: key check, per-user rate limit, plan quota, Gemini call, count usage."""
    if not GEMINI_API_KEY:
        raise HTTPException(status_code=500, detail="GEMINI_API_KEY is not set on the server")
    allowed, retry = limiter.check(user["id"])
    if not allowed:
        minutes = max(1, (retry + 59) // 60)
        raise HTTPException(
            status_code=429,
            detail=f"Too many AI requests. Please try again in about {minutes} minute(s).",
            headers={"Retry-After": str(retry)},
        )
    if not await ai_quota(authorization, False):
        raise HTTPException(status_code=429, detail="You have used all AI requests for this month.")
    try:
        async with httpx.AsyncClient(timeout=60) as client:
            text = await ai.generate(client, GEMINI_API_KEY, GEMINI_MODEL, prompt, image)
    except ai.AIError as e:
        log.error("AI error %s: %s", e.status, e.detail)
        raise HTTPException(status_code=e.status, detail=e.detail)
    try:
        await ai_quota(authorization, True)
    except HTTPException:
        pass  # Already logged; do not lose a result the user waited for.
    return text


@app.post("/translate")
async def translate(body: TranslateRequest, authorization: str = Header(default=""), user=Depends(current_user)):
    try:
        prompt = ai.translate_prompt(body.text, body.source, body.target)
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))
    return {"translation": await run_ai(prompt, translate_limiter, user, authorization)}


@app.post("/translate-image")
async def translate_image(body: ImageTranslateRequest, authorization: str = Header(default=""), user=Depends(current_user)):
    try:
        image = ai.decode_image(body.image)
        prompt = ai.image_translate_prompt(body.target)
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))
    raw = await run_ai(prompt, image_limiter, user, authorization, image)
    try:
        original, translation = ai.parse_image_result(raw)
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))
    return {"original": original, "translation": translation}


@app.post("/translate-document")
async def translate_document(body: DocumentTranslateRequest, authorization: str = Header(default=""), user=Depends(current_user)):
    if bool(body.pdf) == bool(body.text and body.text.strip()):
        raise HTTPException(status_code=422, detail="Send either a PDF or text")
    try:
        prompt = ai.document_prompt(body.target, bool(body.pdf))
        attachment = ai.decode_pdf(body.pdf) if body.pdf else None
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))
    if attachment is None:
        prompt += "\n<<<TEXT\n" + body.text + "\nTEXT>>>"
    raw = (await run_ai(prompt, document_limiter, user, authorization, attachment)).strip()
    if not raw or raw.upper().startswith("NO_TEXT"):
        raise HTTPException(status_code=422, detail="No readable text was found in the document")
    return {"translation": raw}


@app.post("/studio")
async def studio(body: StudioRequest, authorization: str = Header(default=""), user=Depends(current_user)):
    try:
        prompt = ai.studio_prompt(body.task, body.text, body.tone, body.language)
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))
    return {"result": await run_ai(prompt, studio_limiter, user, authorization)}


@app.get("/health")
def health():
    return {
        "status": "ok",
        "service": "PROJECT-ATLAS",
        "version": app.version,
        "model": GEMINI_MODEL,
        "gemini_key_set": bool(GEMINI_API_KEY),
        "device_alerts_enabled": bool(RESEND_API_KEY),
        "billing_enabled": BILLING is not None,
        "payhere_sandbox": PAYHERE_SANDBOX,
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


class CheckoutRequest(BaseModel):
    plan_id: str = Field(pattern=r"^[a-z_]{2,30}$")
    first_name: str = Field(min_length=1, max_length=60)
    last_name: str = Field(min_length=1, max_length=60)
    phone: str = Field(pattern=r"^\+?[0-9][0-9 \-]{6,19}$")
    address: str = Field(min_length=3, max_length=200)
    city: str = Field(min_length=2, max_length=60)


@app.post("/billing/checkout")
async def billing_checkout(body: CheckoutRequest, user=Depends(current_user)):
    if BILLING is None:
        raise HTTPException(status_code=503, detail="Online billing is not available yet.")

    allowed, retry = checkout_limiter.check(user["id"])
    if not allowed:
        raise HTTPException(status_code=429, detail="Too many attempts. Try again later.",
                            headers={"Retry-After": str(retry)})

    customer = body.model_dump()
    async with httpx.AsyncClient(timeout=20) as client:
        result = await billing.create_checkout(client, BILLING, user, customer, body.plan_id)

    errors = {
        "plan_unavailable": (400, "This plan cannot be purchased."),
        "already_paid": (409, "You already have a paid plan."),
        "db": (502, "Could not start the payment. Please try again."),
    }
    if "error" in result:
        code, detail = errors[result["error"]]
        raise HTTPException(status_code=code, detail=detail)
    return result


@app.post("/billing/payhere/notify")
async def payhere_notify(request: Request):
    """Server-to-server callback from PayHere. Trusted only after the md5sig check."""
    if BILLING is None:
        return PlainTextResponse("billing disabled", status_code=503)

    raw = await request.body()
    if len(raw) > 20000:
        return PlainTextResponse("too large", status_code=413)

    params = {k: v[0] for k, v in parse_qs(raw.decode("utf-8", "replace")).items()}
    async with httpx.AsyncClient(timeout=20) as client:
        outcome = await billing.process_notify(client, BILLING, params)

    log.info("PayHere notify order=%s outcome=%s", params.get("order_id", "?")[:40], outcome)
    if outcome == "bad_signature":
        return PlainTextResponse("invalid", status_code=400)
    if outcome == "error":
        return PlainTextResponse("retry", status_code=500)  # let PayHere retry later
    return PlainTextResponse("OK")
