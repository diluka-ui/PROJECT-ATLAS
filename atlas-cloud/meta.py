import os, httpx

class Memory:  # testing only
    def __init__(s): s.d = {}
    def add(s, row): s.d[row["id"]] = row
    def get(s, i): return s.d.get(i)
    def all(s): return list(s.d.values())
    def remove(s, i): s.d.pop(i, None)

class Supabase:
    def __init__(s):
        k = os.environ["SUPABASE_SERVICE_KEY"]
        s.c = httpx.Client(base_url=os.environ["SUPABASE_URL"] + "/rest/v1", headers={"apikey": k, "Authorization": "Bearer " + k})
    def _r(s, m, **kw):
        r = s.c.request(m, "/cloud_files", **kw); r.raise_for_status(); return r
    def add(s, row): s._r("POST", json=row)
    def get(s, i):
        x = s._r("GET", params={"id": "eq." + i}).json(); return x[0] if x else None
    def all(s): return s._r("GET", params={"order": "name", "limit": "1000"}).json()
    def remove(s, i): s._r("DELETE", params={"id": "eq." + i})

def load(): return Memory() if os.getenv("META") == "memory" else Supabase()
