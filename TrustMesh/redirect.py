"""Serve the previous Render hostname without opening a second classroom hub."""

from fastapi import FastAPI, Request
from fastapi.responses import RedirectResponse

app = FastAPI(openapi_url=None, docs_url=None, redoc_url=None)
ORIGIN = "https://trustmesh-rafat004.onrender.com"


@app.get("/health")
def health():
    return {"ready": True}


@app.api_route("/{path:path}", methods=["GET", "HEAD"])
def forward(request: Request, path: str):
    target = "/demo" if path in ("demo", "demo/", "static/demo.html") else "/"
    if target == "/demo" and request.url.query:
        target += "?" + request.url.query
    return RedirectResponse(ORIGIN + target, status_code=308)
