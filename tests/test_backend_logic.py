import asyncio
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "backend"))

import devices  # noqa: E402
from ratelimit import RateLimiter  # noqa: E402


def test_limiter_hour_and_day_windows():
    rl = RateLimiter([(2, 3600), (3, 86400)])
    assert rl.check("u", now=0) == (True, 0)
    assert rl.check("u", now=10) == (True, 0)
    ok, retry = rl.check("u", now=20)
    assert not ok and 3570 <= retry <= 3600          # hour limit, frees when first hit expires
    assert rl.check("u", now=3601) == (True, 0)      # hour passed
    ok, retry = rl.check("u", now=3700)
    assert not ok and retry > 3600                    # now the daily limit (3) blocks
    assert rl.check("other", now=3700) == (True, 0)   # keys are independent
    assert rl.check("u", now=86401 + 20) == (True, 0)


def test_limiter_disabled_when_no_rules():
    assert RateLimiter([(0, 3600)]).check("u") == (True, 0)


class Resp:
    def __init__(self, code, data=None):
        self.status_code, self._d = code, data or []

    def json(self):
        return self._d


class FakeClient:
    def __init__(self, existing, post_code=201):
        self.existing, self.post_code, self.calls = existing, post_code, []

    async def get(self, url, params=None, headers=None):
        self.calls.append(("get", params))
        assert headers["Authorization"] == "Bearer tok" and headers["apikey"] == "key"
        return Resp(200, [{"device_id": d} for d in self.existing])

    async def patch(self, url, params=None, headers=None, json=None):
        self.calls.append(("patch", params, json))
        return Resp(204)

    async def post(self, url, headers=None, json=None):
        self.calls.append(("post", json))
        return Resp(self.post_code)


def run(coro):
    return asyncio.run(coro)


def reg(client, dev="dev-aaaaaaaa"):
    return run(devices.register(client, "https://x.supabase.co", "key", "tok", "uid", dev, "Chrome on Android"))


def test_first_device_is_saved_without_alert():
    c = FakeClient([])
    assert reg(c) == {"status": "ok", "new": True, "alert": False}
    assert c.calls[-1][0] == "post"


def test_second_device_triggers_alert():
    c = FakeClient(["dev-bbbbbbbb"])
    assert reg(c) == {"status": "ok", "new": True, "alert": True}


def test_known_device_only_updates_last_seen():
    c = FakeClient(["dev-aaaaaaaa", "dev-bbbbbbbb"])
    assert reg(c) == {"status": "ok", "new": False, "alert": False}
    assert [x[0] for x in c.calls] == ["get", "patch"]


def test_parallel_registration_conflict_is_not_an_alert():
    assert reg(FakeClient(["dev-bbbbbbbb"], post_code=409)) == {"status": "ok", "new": False, "alert": False}


def test_db_failure_reports_error():
    assert reg(FakeClient(["x"], post_code=500))["status"] == "error"


def test_clean_label_and_alert_text():
    dirty = devices.clean_label("<b>Chrome</b>\n on Android")
    assert not any(ch in dirty for ch in "<>\n")
    assert devices.clean_label("") == "Unknown device"
    assert len(devices.clean_label("a" * 500)) == 120
    subject, text = devices.build_alert("Chrome on Android", "1.2.3.4")
    assert "new device" in subject and "Chrome on Android" in text and "1.2.3.4" in text
