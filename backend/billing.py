"""PayHere subscription billing. Pure logic: the HTTP client and config are passed in.

Money flow (card data never touches this app):
  1. /billing/checkout creates a pending order and returns signed form fields.
  2. The browser posts those fields to PayHere and the customer pays there.
  3. PayHere calls /billing/payhere/notify (server to server). We verify the md5sig,
     check the order, amount and currency, then set the plan with the Supabase
     service key. Clients can never write user_plans themselves.
"""
import hashlib
import hmac
import uuid
from dataclasses import dataclass
from datetime import datetime, timezone

STOP_TYPES = {"RECURRING_STOPPED", "RECURRING_COMPLETE"}


@dataclass
class Config:
    merchant_id: str
    merchant_secret: str
    sandbox: bool
    supabase_url: str
    service_key: str
    notify_url: str
    return_url: str
    cancel_url: str


def _md5(text):
    return hashlib.md5(text.encode("utf-8")).hexdigest().upper()


def money(amount):
    return f"{float(amount):.2f}"


def checkout_hash(merchant_id, order_id, amount, currency, secret):
    return _md5(f"{merchant_id}{order_id}{money(amount)}{currency}{_md5(secret)}")


def notify_signature(merchant_id, order_id, payhere_amount, payhere_currency, status_code, secret):
    return _md5(f"{merchant_id}{order_id}{payhere_amount}{payhere_currency}{status_code}{_md5(secret)}")


def action_url(sandbox):
    return "https://sandbox.payhere.lk/pay/checkout" if sandbox else "https://www.payhere.lk/pay/checkout"


def _headers(cfg, extra=None):
    # New-style secret keys (sb_secret_...) go in apikey only; legacy JWT keys also as Bearer.
    h = {"apikey": cfg.service_key, "Content-Type": "application/json"}
    if not cfg.service_key.startswith("sb_"):
        h["Authorization"] = f"Bearer {cfg.service_key}"
    h.update(extra or {})
    return h


def _now():
    return datetime.now(timezone.utc).isoformat()


async def _get(client, cfg, table, params):
    r = await client.get(f"{cfg.supabase_url}/rest/v1/{table}", params=params, headers=_headers(cfg))
    if r.status_code != 200:
        raise RuntimeError(f"{table} lookup failed")
    return r.json()


async def _write(client, cfg, method, table, params, body, prefer="return=minimal"):
    r = await client.request(
        method,
        f"{cfg.supabase_url}/rest/v1/{table}",
        params=params,
        headers=_headers(cfg, {"Prefer": prefer}),
        json=body,
    )
    if r.status_code not in (200, 201, 204):
        raise RuntimeError(f"{table} write failed")


async def create_checkout(client, cfg, user, customer, plan_id):
    """Return {"action", "fields"} or {"error": code}. Codes: plan_unavailable, already_paid, db."""
    try:
        plans = await _get(client, cfg, "plans", {
            "id": f"eq.{plan_id}",
            "select": "id,name,price_lkr,billing_period_months",
        })
        current = await _get(client, cfg, "user_plans", {
            "user_id": f"eq.{user['id']}", "select": "plan_id",
        })
    except RuntimeError:
        return {"error": "db"}

    plan = plans[0] if plans else None
    if not plan or not plan.get("price_lkr") or not plan.get("billing_period_months"):
        return {"error": "plan_unavailable"}

    if current and current[0].get("plan_id") not in (None, "free"):
        return {"error": "already_paid"}

    order_id = "ATLAS-" + uuid.uuid4().hex[:20]
    amount = int(plan["price_lkr"])
    months = int(plan["billing_period_months"])

    try:
        await _write(client, cfg, "POST", "orders", None, {
            "order_id": order_id,
            "user_id": user["id"],
            "plan_id": plan["id"],
            "amount": amount,
            "currency": "LKR",
            "period_months": months,
        })
    except RuntimeError:
        return {"error": "db"}

    fields = {
        "merchant_id": cfg.merchant_id,
        "return_url": cfg.return_url,
        "cancel_url": cfg.cancel_url,
        "notify_url": cfg.notify_url,
        "order_id": order_id,
        "items": f"PROJECT-ATLAS {plan['name']} plan",
        "currency": "LKR",
        "amount": money(amount),
        "recurrence": f"{months} Month",
        "duration": "Forever",
        "first_name": customer["first_name"],
        "last_name": customer["last_name"],
        "email": user.get("email", ""),
        "phone": customer["phone"],
        "address": customer["address"],
        "city": customer["city"],
        "country": "Sri Lanka",
        "custom_1": user["id"],
    }
    fields["hash"] = checkout_hash(cfg.merchant_id, order_id, amount, "LKR", cfg.merchant_secret)
    return {"action": action_url(cfg.sandbox), "fields": fields, "sandbox": cfg.sandbox}


async def process_notify(client, cfg, params):
    """Handle a PayHere notification. Returns a short outcome string.

    "bad_signature" means reject (HTTP 400); everything else is answered with 200.
    """
    order_id = params.get("order_id", "")
    expected = notify_signature(
        cfg.merchant_id,
        order_id,
        params.get("payhere_amount", ""),
        params.get("payhere_currency", ""),
        params.get("status_code", ""),
        cfg.merchant_secret,
    )
    given = params.get("md5sig", "").upper()
    if params.get("merchant_id") != cfg.merchant_id or not hmac.compare_digest(expected, given):
        return "bad_signature"

    try:
        orders = await _get(client, cfg, "orders", {"order_id": f"eq.{order_id}", "select": "*"})
        if not orders:
            return "unknown_order"
        order = orders[0]

        if (money(order["amount"]) != money(params.get("payhere_amount", "0"))
                or order["currency"] != params.get("payhere_currency")):
            return "amount_mismatch"

        status = params.get("status_code", "")
        message_type = params.get("message_type", "")
        uid, plan_id = order["user_id"], order["plan_id"]

        if message_type in STOP_TYPES or status == "-3":
            await _downgrade(client, cfg, uid, plan_id)
            await _patch_order(client, cfg, order_id, {"status": "stopped"})
            return "stopped"

        if status == "2":
            await _write(client, cfg, "POST", "user_plans", {"on_conflict": "user_id"}, {
                "user_id": uid, "plan_id": plan_id, "updated_at": _now(),
            }, prefer="resolution=merge-duplicates,return=minimal")
            await _patch_order(client, cfg, order_id, {
                "status": "active",
                "payhere_payment_id": params.get("payment_id"),
                "subscription_id": params.get("subscription_id"),
            })
            return "activated"

        if status in ("-1", "-2") and order["status"] == "pending":
            await _patch_order(client, cfg, order_id, {"status": "failed"})
            return "failed"

        return "ignored"
    except (RuntimeError, KeyError, ValueError):
        return "error"


async def _patch_order(client, cfg, order_id, body):
    body = {**body, "updated_at": _now()}
    await _write(client, cfg, "PATCH", "orders", {"order_id": f"eq.{order_id}"}, body)


async def _downgrade(client, cfg, user_id, plan_id):
    # Only if the user is still on the plan this order paid for.
    await _write(client, cfg, "PATCH", "user_plans",
                 {"user_id": f"eq.{user_id}", "plan_id": f"eq.{plan_id}"},
                 {"plan_id": "free", "updated_at": _now()})
