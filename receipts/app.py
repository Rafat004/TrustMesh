import json
import os
from pathlib import Path
from typing import Literal

from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import FileResponse, JSONResponse, Response
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, ConfigDict, Field
from starlette.concurrency import run_in_threadpool
from starlette.middleware.trustedhost import TrustedHostMiddleware

from .assessment import decide, source
from .cases import run_case
from .documents import MAX_BYTES, add_document, export, sample
from .hub import Hub
from .inference import MODEL

WEB = Path(__file__).parent / "web"


class Quiz(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    theme: Literal["School", "Market", "Sports"] = "School"
    peer: bool = False
    model: bool = False


class Login(BaseModel):
    email: str = Field(max_length=254)
    password: str = Field(min_length=1, max_length=512)


class Assessment(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    document: str = Field(min_length=64, max_length=64)
    grade: int = Field(ge=3, le=12)
    count: int = Field(ge=1, le=10)
    easy: int = Field(ge=0, le=10)
    hard: int = Field(ge=0, le=10)
    focus: str = Field(max_length=180)
    format: Literal["Multiple choice", "Short answer", "Mixed"]


def create_app(root=None, delay=1.4, teachers=None, remote=False, host=None):
    local = (
        None
        if teachers
        else Hub(root or os.getenv("RECEIPTS_HOME", ".runtime-v3"), delay)
    )
    provider = "openrouter" if remote else "ollama"
    app = FastAPI(title="TrustMesh", docs_url=None, redoc_url=None, openapi_url=None)
    app.state.hub = local
    app.add_middleware(
        TrustedHostMiddleware,
        allowed_hosts=[host] if host else ["localhost", "127.0.0.1", "testserver"],
    )

    @app.middleware("http")
    async def local_controls(request: Request, call_next):
        if request.method == "POST":
            origin = request.headers.get("origin")
            if request.headers.get("x-receipts") != "teacher" or (
                origin
                and origin
                != ("https://" + host if host else str(request.base_url).rstrip("/"))
            ):
                return JSONResponse({"detail": "Local dashboard only"}, status_code=403)
        if request.url.path.startswith("/api/") and request.url.path not in (
            "/api/login",
            "/api/logout",
        ):
            request.state.hub = (
                await run_in_threadpool(
                    teachers.resolve, request.cookies.get("teacher")
                )
                if teachers
                else local
            )
            if request.state.hub is None:
                return JSONResponse(
                    {"detail": "Teacher sign-in required"}, status_code=401
                )
        response = await call_next(request)
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Cache-Control"] = "no-store"
        response.headers["Content-Security-Policy"] = (
            "default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'"
        )
        return response

    @app.exception_handler(ValueError)
    async def invalid(request, error):
        return JSONResponse({"detail": str(error)}, status_code=409)

    @app.get("/")
    def index():
        return FileResponse(WEB / "index.html")

    @app.get("/health")
    def health():
        return {"ready": True}

    @app.post("/api/login")
    def login(credentials: Login, response: Response):
        if not teachers:
            raise HTTPException(404)
        token = teachers.login(credentials.email, credentials.password)
        response.set_cookie(
            "teacher",
            token,
            secure=True,
            httponly=True,
            samesite="strict",
            max_age=3600,
        )
        return {"ok": True}

    @app.post("/api/logout")
    def logout(request: Request, response: Response):
        if teachers:
            with teachers.lock:
                teachers.sessions.pop(request.cookies.get("teacher"), None)
        response.delete_cookie("teacher", secure=True, httponly=True, samesite="strict")
        return {"ok": True}

    @app.get("/api/state")
    def state(request: Request):
        model = "" if remote else os.getenv("RECEIPTS_MODEL", "")
        return dict(
            request.state.hub.state(),
            provider=provider,
            hosted=bool(teachers),
            model=model if "cloud" not in model.lower() else "",
        )

    @app.post("/api/quiz")
    def quiz(options: Quiz, request: Request):
        hub = request.state.hub
        if options.model and (remote or not os.getenv("RECEIPTS_MODEL")):
            raise HTTPException(409, "No local model configured")
        return {"id": hub.start(**options.model_dump())}

    @app.post("/api/documents")
    async def upload(request: Request, title: str):
        buf = bytearray()
        async for part in request.stream():
            if len(buf) + len(part) > MAX_BYTES:
                raise HTTPException(413, "PDF exceeds 10 MB")
            buf.extend(part)
        hub = request.state.hub

        return {"id": await run_in_threadpool(add_document, hub, bytes(buf), title)}

    @app.get("/api/sample")
    def sample_pdf():
        return Response(sample(), media_type="application/pdf")

    @app.post("/api/sample")
    def use_sample(request: Request):
        hub = request.state.hub
        # Reuse the same PDF byte stream for deduplication.
        return {"id": add_document(hub, sample(), "Luma Island field journal")}

    @app.get("/api/documents/{ident}")
    def document(ident: str, request: Request):
        hub = request.state.hub
        title, pages = source(hub, ident)
        return {"title": title, "pages": pages}

    @app.post("/api/assessment")
    def assessment(options: Assessment, request: Request):
        hub = request.state.hub
        if options.easy + options.hard > options.count:
            raise ValueError("Difficulty counts exceed the total.")
        title, _ = source(hub, options.document)
        return {
            "id": hub.launch(
                dict(
                    options.model_dump(),
                    theme=title,
                    model=MODEL if not remote else "OpenRouter free",
                    provider=provider,
                )
            )
        }

    @app.post("/api/decision/{rid}/{choice}")
    def decision(rid: int, choice: Literal["approve", "decline"], request: Request):
        hub = request.state.hub
        decide(hub, rid, choice == "approve")
        return {"ok": True}

    @app.get("/api/export/{rid}/{kind}")
    def download(
        rid: int,
        kind: Literal["student", "teacher", "evidence", "json"],
        request: Request,
    ):
        hub = request.state.hub
        with hub.tx() as db:
            row = db.execute(
                "SELECT * FROM runs WHERE id=? AND status='Verified'", (rid,)
            ).fetchone()
            if not row:
                raise HTTPException(404)
            run = dict(row)
            for field in ["result", "options"]:
                run[field] = json.loads(run[field])
            run["contracts"] = [
                dict(r)
                for r in db.execute("SELECT * FROM receipts WHERE run=?", (rid,))
            ]
        headers = {
            "Content-Disposition": f'attachment; filename="quiz-{rid}-{kind}.{"json" if kind == "json" else "pdf"}"'
        }
        if kind == "json":
            return JSONResponse(run, headers=headers)
        if "document" not in run["options"]:
            raise HTTPException(404)
        return Response(
            export(run, kind), media_type="application/pdf", headers=headers
        )

    @app.post("/api/control/{name}/{action}")
    def control(name: str, action: Literal["stop", "resume"], request: Request):
        hub = request.state.hub
        hub.control(name, action == "stop")
        return {"ok": True}

    @app.post("/api/case/{name}")
    def case(name: str):
        return run_case(name)

    app.mount("/static", StaticFiles(directory=WEB))
    return app
