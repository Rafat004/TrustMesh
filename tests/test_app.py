import asyncio

from httpx import ASGITransport, AsyncClient

from receipts.app import create_app


def test_api(tmp_path):
    asyncio.run(check_api(tmp_path))


async def check_api(tmp_path):
    transport = ASGITransport(app=create_app(tmp_path, 0))
    async with AsyncClient(transport=transport, base_url="http://localhost") as client:
        assert (await client.get("/")).status_code == 200
        assert (await client.post("/api/quiz", json={})).status_code == 403
        client.headers.update({"X-Receipts": "teacher"})
        assert (
            await client.post("/api/quiz", json={"theme": "Other"})
        ).status_code == 422
        assert (await client.post("/api/quiz", json={"peer": True})).status_code == 200
        for _ in range(100):
            state = (await client.get("/api/state")).json()
            if state["runs"][0]["status"] != "Running":
                break
            await asyncio.sleep(0.02)
        assert len(state["receipts"]) == 3
        assert (await client.post("/api/case/bad-work")).json()["passed"]
        assert (await client.get("/api/state")).json() == state
        assert (await client.post("/api/control/All/stop")).status_code == 200
        assert (await client.post("/api/quiz", json={})).status_code == 409
        assert (await client.post("/api/control/All/resume")).status_code == 200
