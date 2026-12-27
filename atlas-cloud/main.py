import os, uuid, secrets
from urllib.parse import quote
from fastapi import FastAPI, UploadFile, HTTPException, Header, Depends
from fastapi.responses import Response
import providers, meta

API_KEY = os.environ["ATLAS_CLOUD_API_KEY"]
MAX = 25 * 1024**2
stores, db = providers.load(), meta.load()

def auth(x_api_key: str = Header("")):
    if not secrets.compare_digest(x_api_key.encode(), API_KEY.encode()): raise HTTPException(401, "Bad API key")

app = FastAPI(title="Atlas Cloud", dependencies=[Depends(auth)])

def used():
    u = {n: 0 for n in stores}
    for f in db.all():
        if f["provider"] in u: u[f["provider"]] += f["size"]
    return u

def find(i):
    f = db.get(i)
    if not f: raise HTTPException(404, "Not found")
    return f

@app.post("/files")
def upload(file: UploadFile):
    data = file.file.read(MAX + 1)
    if len(data) > MAX: raise HTTPException(413, "Max 25 MB")
    u = used()
    name = max(stores, key=lambda n: stores[n].quota - u[n])
    if stores[name].quota - u[name] < len(data): raise HTTPException(507, "Storage full")
    i = uuid.uuid4().hex
    stores[name].put(i, data)
    row = {"id": i, "name": file.filename, "size": len(data), "provider": name}
    db.add(row); return row

@app.get("/files")
def listing(): return db.all()

@app.get("/files/{i}")
def download(i: str):
    f = find(i)
    return Response(stores[f["provider"]].get(i), media_type="application/octet-stream",
                    headers={"Content-Disposition": "attachment; filename*=UTF-8''" + quote(f["name"])})

@app.delete("/files/{i}")
def delete(i: str):
    f = find(i); stores[f["provider"]].delete(i); db.remove(i); return {"ok": True}

@app.get("/usage")
def usage(): return {n: {"used": v, "quota": stores[n].quota} for n, v in used().items()}
