import time

from TrustMesh import agents
from TrustMesh.hub import Hub


def test_stories():
    for theme in agents.THEMES:
        for seed in range(100):
            for r in agents.write(theme, seed):
                assert agents.solve(r["text"]) == r["key"]


def test_handoff(tmp_path):
    hub = Hub(tmp_path, 0)
    hub.start(background=False)
    s = hub.state()
    assert s["runs"][0]["status"] == "Verified", s["events"]
    assert len(s["receipts"]) == 2
    assert len(s["runs"][0]["result"]) == 5
    hub.start(peer=True, background=False)
    assert len(hub.state()["receipts"]) == 5
    assert hub.state()["cards"]["Sigma"]["bonus"] == 10
    hub.start(background=False)
    assert hub.state()["cards"]["Quill"]["jobs"] == 1


def test_stop(tmp_path):
    hub = Hub(tmp_path, 0.12)
    hub.start()
    for _ in range(80):
        if hub.state()["jobs"]:
            break
        time.sleep(0.005)
    writer = hub.state()["jobs"][0]["worker"]
    hub.control(writer, True)
    hub.control(writer, False)
    time.sleep(0.2)
    assert hub.state()["runs"][0]["status"] == "Stopped"
    assert not hub.state()["receipts"]


def test_dispute(tmp_path, monkeypatch):
    hub = Hub(tmp_path, 0)
    original = agents.write

    def changed(*args):
        rows = original(*args)
        rows[0]["text"] = agents.story([2, 1, 101], "books", 0)
        return rows

    monkeypatch.setattr(agents, "write", changed)
    hub.start(background=False)
    s = hub.state()
    assert s["runs"][0]["status"] == "Held"
    assert not s["faults"] and not s["receipts"]
