from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="PROJECT-ATLAS API", version="0.1.0")

# Local development only. Restrict to the real frontend URL before deploying.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://127.0.0.1:5500", "http://localhost:5500", "http://localhost:8158", "http://127.0.0.1:8158"],
    allow_methods=["GET"],
    allow_headers=["*"],
)


@app.get("/health")
def health():
    return {"status": "ok", "service": "PROJECT-ATLAS"}
