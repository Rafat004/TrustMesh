import asyncio
from io import BytesIO

import httpx
import pytest
from pypdf import PdfReader

from TrustMesh import inference
from TrustMesh.app import create_app
from TrustMesh.assessment import decide
from TrustMesh.documents import add_document, extract, passages, pdf, sample
from TrustMesh.hub import Hub


def source_pdf():
    return pdf(
        "Rivers",
        [
            (
                "Rivers",
                [
                    "At the Willow river station researchers use a bronze wheel to measure flow."
                ],
            )
        ],
    )


def test_trustmesh_pdf_and_legacy_sample():
    pages = extract(sample())
    assert all(page.startswith("TrustMesh /") for page in pages)
    old = [page.replace("TrustMesh /", "RECEIPTS /") for page in pages]
    assert passages(pages, "") == passages(old, "")
    assert all("TrustMesh" not in item["quote"] for item in passages(pages, ""))


def settings(doc):
    return {
        "document": doc,
        "grade": 8,
        "count": 1,
        "easy": 1,
        "hard": 0,
        "format": "Multiple choice",
        "focus": "river",
    }


@pytest.fixture
def replies(monkeypatch):
    def draft(*args):
        return {
            "question": "What device measures the flow at Willow river station?",
            "answer": "bronze wheel",
            "explanation": "The researchers measure river flow with a bronze wheel.",
            "wrong1": "paper fan",
            "wrong2": "clock",
            "wrong3": "rubber band",
        }

    monkeypatch.setattr(inference, "draft", draft)
    monkeypatch.setattr(inference, "blind", lambda *args: "bronze wheel")


def test_pdf_parsing():
    with pytest.raises(ValueError):
        extract(b"hello")
    assert len(extract(sample())) == 3
    assert passages(extract(sample()), "graph")[0]["page"] == 3


def test_dispute_never_rewards(tmp_path, monkeypatch, replies):
    h = Hub(tmp_path, 0)
    monkeypatch.setattr(inference, "blind", lambda *args: "clock")
    doc = add_document(h, source_pdf(), "Rivers")
    h.launch(dict(settings(doc), theme="Rivers"), False)
    s = h.state()
    assert s["runs"][0]["status"] == "Held"
    assert not s["receipts"] and not s["faults"]


@pytest.mark.parametrize("choice", ["stop", "decline", "approve"])
def test_teacher_decision(tmp_path, replies, choice):
    h = Hub(tmp_path, 0)
    doc = add_document(h, source_pdf(), "Rivers")
    rid = h.launch(dict(settings(doc), theme="Rivers"), False)
    assert h.state()["runs"][0]["status"] == "Review" and not h.state()["receipts"]
    if choice == "stop":
        h.control("Scholar", True)
        h.control("Scholar", False)
    else:
        decide(h, rid, choice == "approve")
    with pytest.raises(ValueError):
        decide(h, rid, True)
    assert len(h.state()["receipts"]) == (4 if choice == "approve" else 0)


def test_downloads(tmp_path, replies):
    async def flow():
        app = create_app(tmp_path, 0)
        async with httpx.AsyncClient(
            transport=httpx.ASGITransport(app=app),
            base_url="http://localhost",
            headers={"X-Receipts": "teacher"},
        ) as client:
            response = await client.post(
                "/api/documents?title=Chapter", content=source_pdf()
            )
            doc = response.json()["id"]
            rid = (await client.post("/api/assessment", json=settings(doc))).json()[
                "id"
            ]
            for _ in range(100):
                if app.state.hub.state()["runs"][0]["status"] != "Running":
                    break
                await asyncio.sleep(0.01)
            assert (await client.get(f"/api/export/{rid}/json")).status_code == 404
            assert (
                await client.post(f"/api/decision/{rid}/approve")
            ).status_code == 200
            for kind in ["student", "teacher", "evidence"]:
                blob = (await client.get(f"/api/export/{rid}/{kind}")).content
                page = PdfReader(BytesIO(blob)).pages[0].extract_text()
                assert "What device" in page
                assert ("Answer   /" in page or "Answer /" in page) == (
                    kind != "student"
                )
            assert (
                len((await client.get(f"/api/export/{rid}/json")).json()["contracts"])
                == 4
            )

    asyncio.run(flow())


def test_source_mismatch():
    with pytest.raises(ValueError, match="Citation"):
        inference.candidate(
            {"page": 1, "quote": "missing"}, ["original"], "Easy", {}, False, 0, []
        )


def test_near_duplicate_choices(monkeypatch):
    sentence = "The council uses the summary to plan repairs to the collection system."
    monkeypatch.setattr(
        inference,
        "draft",
        lambda *args: {
            "question": "What does the council use the summary for?",
            "answer": "plan repairs to the collection system",
            "wrong1": "plan repairs of the collection system",
            "wrong2": "fund the school",
            "wrong3": "buy more water",
            "explanation": sentence,
        },
    )
    row, why = inference.candidate(
        {"page": 1, "quote": sentence}, [sentence], "Medium", {}, True, 0, []
    )
    assert row is None and "similar" in why


def test_no_answer_leak(monkeypatch):
    def respond(prompt, *args):
        import json

        facts = json.loads(prompt[prompt.index("{") :])
        assert set(facts) == {"source", "question", "choices"}
        return {"answer": "Iris"}

    monkeypatch.setattr(inference, "ask", respond)
    assert (
        inference.blind("Iris chairs the board.", "Who is the chair?", [], 1) == "Iris"
    )


def test_short_draft_reason():
    quote = "The council chose the willow tree to mark the river bank."
    row, reason = inference.candidate(
        {"page": 1, "quote": quote},
        [quote],
        "Easy",
        {},
        False,
        1,
        [],
        data={
            "question": "Which tree was chosen?",
            "answer": "willow",
            "explanation": quote,
        },
    )
    assert row is None and reason == "Question needs at least six words"
