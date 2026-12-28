import asyncio

from httpx import ASGITransport, AsyncClient

from TrustMesh.app import create_app


def test_api(tmp_path):
    asyncio.run(check_api(tmp_path))


async def check_api(tmp_path):
    transport = ASGITransport(app=create_app(tmp_path, 0))
    async with AsyncClient(transport=transport, base_url="http://localhost") as client:
        home = await client.get("/")
        assert home.status_code == 200 and 'href="/demo"' in home.text
        film = await client.get("/demo")
        assert film.status_code == 200 and "demo.js" in film.text
        assert "img-src 'self' data:" in film.headers["content-security-policy"]
        for asset in ("demo.css", "demo.js", "sky.svg", "nunito.woff2"):
            assert (await client.get("/static/" + asset)).status_code == 200
        assert (await client.post("/api/sample", json={})).status_code == 403
        client.headers.update({"X-Receipts": "teacher"})
        assert (await client.post("/api/quiz", json={})).status_code == 404
        state = (await client.get("/api/state")).json()
        assert set(state["preview"]) == {"extract", "write", "verify", "coach"}
        assert state["preview"]["write"] in ("Quill", "Nova")
        assert (await client.post("/api/case/bad-work")).json()["passed"]
        assert (await client.get("/api/state")).json() == state
        assert (await client.post("/api/control/All/stop")).status_code == 200
        assert (await client.get("/api/state")).json()["paused"]
        assert (await client.post("/api/control/All/resume")).status_code == 200
