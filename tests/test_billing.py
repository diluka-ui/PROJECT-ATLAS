import asyncio
import hashlib
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "backend"))

import billing  # noqa: E402

CFG = billing.Config("1200001", "sec-ret", True, "https://x.supabase.co", "sb_secret_abc",
                     "https://api/notify", "https://site/?billing=return", "https://site/?billing=cancel")
USER = {"id": "u1", "email": "a@b.com"}
CUSTOMER = {"first_name": "A", "last_name": "B", "phone": "0771234567", "address": "1 Road", "city": "Colombo"}


class Resp:
    def __init__(self, code, data=None):
        self.status_code, self._d = code, data if data is not None else []

    def json(self):
        return self._d


class FakeDB:
    """Tiny in-memory stand-in for the Supabase REST calls billing.py makes."""

    def __init__(self):
        self.tables = {
            "plans": [
                {"id": "free", "name": "Free", "price_lkr": 0, "billing_period_months": None},
                {"id": "plus", "name": "Plus", "price_lkr": 7500, "billing_period_months": 1},
                {"id": "pro", "name": "Pro", "price_lkr": 10000, "billing_period_months": 1},
            ],
            "user_plans": [],
            "orders": [],
        }
        self.headers_seen = []
        self.rpc_calls = []
        self.rpc_status = 204

    def _rows(self, table, params):
        rows = self.tables[table]
        for k, v in (params or {}).items():
            if k in ("select", "on_conflict"):
                continue
            assert v.startswith("eq."), v
            rows = [r for r in rows if str(r.get(k)) == v[3:]]
        return rows

    async def get(self, url, params=None, headers=None):
        self.headers_seen.append(headers)
        return Resp(200, [dict(r) for r in self._rows(url.rsplit("/", 1)[1], params)])

    async def request(self, method, url, params=None, headers=None, json=None):
        self.headers_seen.append(headers)
        table = url.rsplit("/", 1)[1]
        if url.endswith(("/rpc/payhere_apply", "/rpc/payhere_stop")):
            # The rules live in the database functions; here we only record what Python asks for.
            self.rpc_calls.append((table, json))
            return Resp(self.rpc_status)
        if method == "POST":
            if params and params.get("on_conflict"):
                key = params["on_conflict"]
                for r in self.tables[table]:
                    if r[key] == json[key]:
                        r.update(json)
                        return Resp(201)
            self.tables[table].append({"status": "pending", **json} if table == "orders" else dict(json))
        elif method == "PATCH":
            for r in self._rows(table, params):
                r.update(json)
        return Resp(204)


def run(c):
    return asyncio.run(c)


def md5u(s):
    return hashlib.md5(s.encode()).hexdigest().upper()


def sig(order, amount="7500.00", cur="LKR", status="2", mid="1200001"):
    return md5u(f"{mid}{order}{amount}{cur}{status}{md5u('sec-ret')}")


def notify(order, **kw):
    p = {"merchant_id": "1200001", "order_id": order, "payhere_amount": "7500.00",
         "payhere_currency": "LKR", "status_code": "2", "payment_id": "P1", "subscription_id": "S1"}
    p.update({k: v for k, v in kw.items() if k != "sigkw"})
    p["md5sig"] = kw.get("sig") or sig(order, p["payhere_amount"], p["payhere_currency"], p["status_code"], p["merchant_id"])
    return p


def checkout(db, plan="plus"):
    return run(billing.create_checkout(db, CFG, USER, CUSTOMER, plan))


def test_checkout_hash_matches_payhere_formula():
    res = checkout(FakeDB())
    f = res["fields"]
    assert res["action"] == "https://sandbox.payhere.lk/pay/checkout"
    assert f["amount"] == "7500.00" and f["recurrence"] == "1 Month" and f["duration"] == "Forever"
    assert f["hash"] == md5u(f"1200001{f['order_id']}7500.00LKR{md5u('sec-ret')}")
    assert "sec-ret" not in str(res)  # the secret never leaves the server


def test_checkout_creates_pending_order_and_uses_service_key_header():
    db = FakeDB()
    res = checkout(db)
    order = db.tables["orders"][0]
    assert order["order_id"] == res["fields"]["order_id"] and order["status"] == "pending"
    assert order["user_id"] == "u1" and order["amount"] == 7500 and order["period_months"] == 1
    assert all(h["apikey"] == "sb_secret_abc" and "Authorization" not in h for h in db.headers_seen)


def test_checkout_rejects_free_missing_and_already_paid():
    assert checkout(FakeDB(), "free") == {"error": "plan_unavailable"}
    assert checkout(FakeDB(), "nope") == {"error": "plan_unavailable"}
    db = FakeDB()
    db.tables["user_plans"].append({"user_id": "u1", "plan_id": "plus"})
    assert checkout(db) == {"error": "already_paid"}
    assert db.tables["orders"] == []


def test_notify_success_calls_payhere_apply():
    db = FakeDB()
    order = checkout(db)["fields"]["order_id"]
    assert run(billing.process_notify(db, CFG, notify(order))) == "activated"
    assert db.rpc_calls == [("payhere_apply", {"p_order_id": order, "p_payment_id": "P1", "p_subscription_id": "S1"})]
    assert db.tables["user_plans"] == []  # Python never writes plans directly


def test_notify_database_failure_asks_payhere_to_retry():
    db = FakeDB()
    order = checkout(db)["fields"]["order_id"]
    db.rpc_status = 500
    assert run(billing.process_notify(db, CFG, notify(order))) == "error"


def test_notify_rejects_forgery_and_tampering():
    db = FakeDB()
    order = checkout(db)["fields"]["order_id"]
    assert run(billing.process_notify(db, CFG, notify(order, sig="0" * 32))) == "bad_signature"
    assert run(billing.process_notify(db, CFG, notify(order, merchant_id="999"))) == "bad_signature"
    # valid signature but a cheaper amount than the order: refuse
    assert run(billing.process_notify(db, CFG, notify(order, payhere_amount="1.00"))) == "amount_mismatch"
    assert run(billing.process_notify(db, CFG, notify("ATLAS-unknown"))) == "unknown_order"
    assert db.tables["user_plans"] == [] and db.rpc_calls == []


def test_failed_payment_does_not_activate():
    db = FakeDB()
    order = checkout(db)["fields"]["order_id"]
    assert run(billing.process_notify(db, CFG, notify(order, status_code="-2"))) == "failed"
    assert db.tables["user_plans"] == [] and db.tables["orders"][0]["status"] == "failed"


def test_stop_and_chargeback_call_payhere_stop():
    db = FakeDB()
    order = checkout(db)["fields"]["order_id"]
    assert run(billing.process_notify(db, CFG, notify(order, message_type="RECURRING_STOPPED"))) == "stopped"
    assert run(billing.process_notify(db, CFG, notify(order, status_code="-3"))) == "stopped"
    assert [(name, body["p_chargeback"]) for name, body in db.rpc_calls] == [
        ("payhere_stop", False), ("payhere_stop", True)]


def test_live_action_url_and_legacy_key_header():
    assert billing.action_url(False) == "https://www.payhere.lk/pay/checkout"
    cfg = billing.Config("m", "s", False, "u", "eyJlegacy", "n", "r", "c")
    assert billing._headers(cfg)["Authorization"] == "Bearer eyJlegacy"
