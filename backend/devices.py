"""New-device tracking and alert email. Pure logic: the HTTP client is passed in.

Rows are read and written with the user's own Supabase token, so Row Level
Security (user_id = auth.uid()) applies. The backend never uses a service key.
"""
import re
from datetime import datetime, timezone

_CONTROL = re.compile(r"[\x00-\x1f\x7f<>]")


def clean_label(label):
    label = _CONTROL.sub(" ", label or "").strip()
    return (label or "Unknown device")[:120]


async def register(client, supabase_url, api_key, token, user_id, device_id, label):
    """Return {"status": "ok"|"error", "new": bool, "alert": bool}.

    alert is True only when this is a new device AND the account already had
    other devices (the very first device never triggers an alert).
    """
    base = supabase_url.rstrip("/") + "/rest/v1/devices"
    headers = {
        "Authorization": f"Bearer {token}",
        "apikey": api_key,
        "Content-Type": "application/json",
    }

    r = await client.get(
        base,
        params={"select": "device_id", "user_id": f"eq.{user_id}"},
        headers=headers,
    )
    if r.status_code != 200:
        return {"status": "error", "new": False, "alert": False}

    known = {row.get("device_id") for row in r.json()}

    if device_id in known:
        await client.patch(
            base,
            params={"user_id": f"eq.{user_id}", "device_id": f"eq.{device_id}"},
            headers=headers,
            json={"last_seen": datetime.now(timezone.utc).isoformat(), "label": label},
        )
        return {"status": "ok", "new": False, "alert": False}

    r = await client.post(
        base,
        headers={**headers, "Prefer": "return=minimal"},
        json={"user_id": user_id, "device_id": device_id, "label": label},
    )
    if r.status_code == 409:  # registered by a parallel request
        return {"status": "ok", "new": False, "alert": False}
    if r.status_code not in (200, 201, 204):
        return {"status": "error", "new": False, "alert": False}

    return {"status": "ok", "new": True, "alert": len(known) > 0}


def build_alert(label, ip, when=None):
    when = when or datetime.now(timezone.utc)
    stamp = when.strftime("%Y-%m-%d %H:%M UTC")
    subject = "PROJECT-ATLAS: new device login"
    text = (
        "A new device just signed in to your PROJECT-ATLAS account.\n\n"
        f"Device: {label}\n"
        f"Time: {stamp}\n"
        f"IP address: {ip or 'unknown'}\n\n"
        "If this was you, you can ignore this email.\n"
        "If it was not you, change your account password now "
        "(Profile > Change account password) and remove unknown devices "
        "in the Control Center.\n\n"
        "---\n"
        "ඔබේ PROJECT-ATLAS ගිණුමට නව උපාංගයකින් මේ දැන් ඇතුල් වී ඇත.\n"
        f"උපාංගය: {label}\n"
        f"වේලාව: {stamp}\n"
        f"IP ලිපිනය: {ip or 'නොදනී'}\n\n"
        "මෙය ඔබ නම් මෙම ඊමේල් එක නොසලකා හරින්න. ඔබ නොවේ නම් වහාම ගිණුම් මුරපදය වෙනස් කරන්න "
        "(Profile > ගිණුම් මුරපදය වෙනස් කරන්න) සහ Control Center හි නොදන්නා උපාංග ඉවත් කරන්න.\n"
    )
    return subject, text


async def send_email(client, api_key, sender, to, subject, text):
    """Send through the Resend HTTP API (Render Free blocks outbound SMTP)."""
    if not api_key:
        return False
    r = await client.post(
        "https://api.resend.com/emails",
        headers={"Authorization": f"Bearer {api_key}"},
        json={"from": sender, "to": [to], "subject": subject, "text": text},
    )
    return r.status_code in (200, 201)
