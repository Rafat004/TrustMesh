import asyncio

from httpx import ASGITransport, AsyncClient

from TrustMesh.redirect import ORIGIN, app


def test_legacy_links():
    async def check():
        async with AsyncClient(
            transport=ASGITransport(app=app), base_url="http://old"
        ) as client:
            assert (await client.get("/health")).status_code == 200
            for path in ("/", "/demo", "/demo?t=60"):
                r = await client.get(path)
                assert r.status_code == 308
                assert r.headers["location"] == ORIGIN + path
            assert (await client.post("/api/login")).status_code == 405

    asyncio.run(check())
