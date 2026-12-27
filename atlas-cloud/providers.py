import os, json, httpx
from pathlib import Path

class Local:  # testing only
    def __init__(s): s.root = Path(os.getenv("LOCAL_DIR", "data")); s.root.mkdir(exist_ok=True); s.quota = 100*1024**2
    def put(s, k, d): (s.root/k).write_bytes(d)
    def get(s, k): return (s.root/k).read_bytes()
    def delete(s, k): (s.root/k).unlink(missing_ok=True)

class Dropbox:
    quota = int(1.8*1024**3)
    def _auth(s):
        r = httpx.post("https://api.dropboxapi.com/oauth2/token", data={"grant_type": "refresh_token", "refresh_token": os.environ["DROPBOX_REFRESH_TOKEN"]},
                       auth=(os.environ["DROPBOX_APP_KEY"], os.environ["DROPBOX_APP_SECRET"]), timeout=30)
        r.raise_for_status(); return {"Authorization": "Bearer " + r.json()["access_token"]}
    def _call(s, url, arg, data=b""):
        h = s._auth() | {"Dropbox-API-Arg": json.dumps(arg), "Content-Type": "application/octet-stream"}
        r = httpx.post("https://content.dropboxapi.com/2/files/" + url, headers=h, content=data, timeout=120); r.raise_for_status(); return r.content
    def put(s, k, d): s._call("upload", {"path": "/" + k, "mode": "add"}, d)
    def get(s, k): return s._call("download", {"path": "/" + k})
    def delete(s, k):
        httpx.post("https://api.dropboxapi.com/2/files/delete_v2", headers=s._auth(), json={"path": "/" + k}, timeout=30).raise_for_status()

class R2:
    quota = 9*1024**3
    def __init__(s):
        import boto3
        s.b = os.environ["R2_BUCKET"]
        s.c = boto3.client("s3", endpoint_url=os.environ["R2_ENDPOINT"], aws_access_key_id=os.environ["R2_KEY_ID"], aws_secret_access_key=os.environ["R2_SECRET"], region_name="auto")
    def put(s, k, d): s.c.put_object(Bucket=s.b, Key=k, Body=d)
    def get(s, k): return s.c.get_object(Bucket=s.b, Key=k)["Body"].read()
    def delete(s, k): s.c.delete_object(Bucket=s.b, Key=k)

class GDrive:
    quota = 10*1024**3
    def _auth(s):
        r = httpx.post("https://oauth2.googleapis.com/token", data={"grant_type": "refresh_token", "refresh_token": os.environ["GDRIVE_REFRESH_TOKEN"],
                       "client_id": os.environ["GDRIVE_CLIENT_ID"], "client_secret": os.environ["GDRIVE_CLIENT_SECRET"]}, timeout=30)
        r.raise_for_status(); return {"Authorization": "Bearer " + r.json()["access_token"]}
    def _id(s, k, h):
        r = httpx.get("https://www.googleapis.com/drive/v3/files", headers=h, params={"q": f"name='{k}' and trashed=false", "fields": "files(id)"}, timeout=30)
        r.raise_for_status(); return r.json()["files"][0]["id"]
    def put(s, k, d):
        body = (b'--x\r\nContent-Type: application/json\r\n\r\n' + json.dumps({"name": k}).encode() +
                b'\r\n--x\r\nContent-Type: application/octet-stream\r\n\r\n' + d + b'\r\n--x--')
        httpx.post("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart", headers=s._auth() | {"Content-Type": "multipart/related; boundary=x"}, content=body, timeout=120).raise_for_status()
    def get(s, k):
        h = s._auth(); r = httpx.get("https://www.googleapis.com/drive/v3/files/" + s._id(k, h), headers=h, params={"alt": "media"}, timeout=120)
        r.raise_for_status(); return r.content
    def delete(s, k):
        h = s._auth(); httpx.delete("https://www.googleapis.com/drive/v3/files/" + s._id(k, h), headers=h, timeout=30).raise_for_status()

def load():
    kinds = {"local": Local, "dropbox": Dropbox, "r2": R2, "gdrive": GDrive}
    return {n.strip(): kinds[n.strip()]() for n in os.getenv("PROVIDERS", "dropbox").split(",")}
