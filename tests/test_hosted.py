import asyncio
import uuid

import httpx

from TrustMesh.app import create_app
from TrustMesh.cloud import Teachers
from TrustMesh.documents import add_document, sample
from TrustMesh.hub import Hub
from TrustMesh.router import Router, eligible


def test_restrict_catalog():
    def model(name, price="0"):
        return {
            "id": name,
            "pricing": {"prompt": price, "completion": "0"},
            "supported_parameters": ["structured_outputs"],
        }

    assert eligible(
        [model("ordinary"), model("provider/model:free"), model("paid:free", "0.01")]
    ) == ["provider/model:free"]


def test_teacher_auth(tmp_path, monkeypatch):
    tenant = str(uuid.uuid4())
    teacher = Teachers(
        "https://example.invalid", "public", "demo@example.invalid", "x" * 32, None
    )
    teacher.hubs[tenant] = Hub(tmp_path, 0)

    def identity(*args, **kwargs):
        return httpx.Response(
            200,
            json={
                "user": {
                    "id": tenant,
                    "email": "demo@example.invalid",
                    "email_confirmed_at": "yes",
                }
            },
        )

    monkeypatch.setattr(httpx, "post", identity)
    app = create_app(teachers=teacher, host="demo.example", remote=True)

    async def flow():
        async with httpx.AsyncClient(
            transport=httpx.ASGITransport(app=app),
            base_url="https://demo.example",
            headers={"X-Receipts": "teacher", "Origin": "https://demo.example"},
        ) as client:
            assert (await client.get("/health")).status_code == 200
            assert (await client.get("/api/state")).status_code == 401
            assert (
                await client.post(
                    "/api/login",
                    json={"email": "other@example.invalid", "password": "test"},
                )
            ).status_code == 401
            login = await client.post(
                "/api/login", json={"email": "demo@example.invalid", "password": "test"}
            )
            assert (
                "HttpOnly" in login.headers["set-cookie"]
                and "Secure" in login.headers["set-cookie"]
            )
            state = (await client.get("/api/state")).json()
            assert state["provider"] == "openrouter" and state["hosted"]
            await client.post("/api/logout")
            assert (await client.post("/api/sample")).status_code == 401

    asyncio.run(flow())


def test_batched_grounding(tmp_path, monkeypatch):
    hub = Hub(tmp_path, 0)
    doc = add_document(hub, sample(), "Island")
    monkeypatch.setattr(
        "TrustMesh.router.catalog", lambda: ["writer:free", "check:free"]
    )
    calls = []

    def batch(self, role, items, *args):
        calls.append(role)
        self.calls += 1
        if role == "write":
            return {
                item["id"]: {
                    "question": f"Which two words start our observation number {item['id']}?",
                    "answer": " ".join(item["source"].split()[:2]),
                    "explanation": "This is the opening phrase.",
                }
                for item in items
            }, "writer:free"
        assert all(set(i) == {"id", "source", "question", "choices"} for i in items)
        return {
            i["id"]: {"answer": " ".join(i["source"].split()[:2])} for i in items
        }, "check:free"

    monkeypatch.setattr(Router, "batch", batch)
    hub.launch(
        {
            "theme": "Island",
            "document": doc,
            "count": 1,
            "grade": 8,
            "easy": 1,
            "hard": 0,
            "format": "Short answer",
            "focus": "rain",
            "provider": "openrouter",
        },
        False,
    )
    assert calls == ["write", "verify"]
    assert hub.state()["runs"][0]["status"] == "Review"
    assert not hub.state()["receipts"]


def test_isolated_email_demo(monkeypatch):
    from TrustMesh.cloud import DEMO_EMAIL

    teacher = Teachers("https://example.invalid", "public", DEMO_EMAIL, "x" * 32, None)
    app = create_app(teachers=teacher, host="demo.example", remote=True)
    params = dict(
        transport=httpx.ASGITransport(app=app),
        base_url="https://demo.example",
        headers={"X-Receipts": "teacher", "Origin": "https://demo.example"},
    )

    async def flow():
        async with httpx.AsyncClient(**params) as a, httpx.AsyncClient(**params) as b:
            for client in (a, b):
                assert (
                    await client.post("/api/demo", json={"email": DEMO_EMAIL})
                ).status_code == 200
            assert not teacher.hubs and not teacher.sessions
            assert (await a.post("/api/sample")).status_code == 200
            await a.post("/api/control/All/stop")
            first = (await a.get("/api/state")).json()
            other = (await b.get("/api/state")).json()
            assert first["demo"] and first["paused"] and len(first["documents"]) == 1
            assert other["demo"] and not other["paused"] and not other["documents"]
            assert first["cards"]["Atlas"]["id"] != other["cards"]["Atlas"]["id"]
            assert (await b.post("/api/case/fake-reviews")).json()["passed"]
            await a.post("/api/logout")
            assert len(teacher.demos) == 1
            assert (await a.get("/api/state")).status_code == 401
            import time

            now = time.monotonic()
            with monkeypatch.context() as m:
                m.setattr("TrustMesh.cloud.time.monotonic", lambda: now + 3601)
                teacher._prune_demos()
            assert not teacher.demos
            assert (await b.get("/api/state")).status_code == 401

    asyncio.run(flow())
