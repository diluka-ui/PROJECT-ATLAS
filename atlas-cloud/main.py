import os, uuid, secrets
from urllib.parse import quote
from fastapi import FastAPI, APIRouter, UploadFile, HTTPException, Header, Depends
from fastapi.responses import Response, FileResponse
import providers, meta

API_KEY = os.environ["ATLAS_CLOUD_API_KEY"]
MAX = 25 * 1024**2
stores, db = providers.load(), meta.load()

def auth(x_api_key: str = Header("")):
    if not secrets.compare_digest(x_api_key.encode(), API_KEY.encode()): raise HTTPException(401, "Bad API key")

app = FastAPI(title="Atlas Cloud", docs_url=None, redoc_url=None, openapi_url=None)
api = APIRouter(dependencies=[Depends(auth)])

def used():
    u = {n: 0 for n in stores}
    for f in db.all():
        if f["provider"] in u: u[f["provider"]] += f["size"]
    return u

def find(i):
    f = db.get(i)
    if not f: raise HTTPException(404, "Not found")
    return f

@api.post("/files")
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

@api.get("/files")
def listing(): return db.all()

@api.get("/files/{i}")
def download(i: str):
    f = find(i)
    return Response(stores[f["provider"]].get(i), media_type="application/octet-stream",
                    headers={"Content-Disposition": "attachment; filename*=UTF-8''" + quote(f["name"])})

@api.delete("/files/{i}")
def delete(i: str):
    f = find(i); stores[f["provider"]].delete(i); db.remove(i); return {"ok": True}

@api.get("/usage")
def usage(): return {n: {"used": v, "quota": stores[n].quota} for n, v in used().items()}

app.include_router(api)

@app.get("/")
def home(): return FileResponse(os.path.join(os.path.dirname(__file__), "index.html"))

@app.get("/privacy")
def privacy():
    return Response("Atlas Cloud privacy policy\n\n"
        "Atlas Cloud is a personal file storage service.\n"
        "It stores the files you upload in connected storage accounts (Dropbox, Google Drive).\n"
        "With Google Drive it uses only the drive.file scope: it can access only files it created.\n"
        "File name, size and storage provider are kept in a database.\n"
        "Data is not sold or used for advertising. Deleting a file removes it from storage.\n"
        "Contact: the support email shown on the Google consent screen.\n", media_type="text/plain; charset=utf-8")
