import pytest

from TrustMesh.identity import discover, sign, verify
from TrustMesh.store import Store


def test_discovery(tmp_path):
    hub = Store(tmp_path)
    cards = hub.profiles()
    cards["Quill"].update(score=30, jobs=2)
    assert discover(cards, "Atlas", "write", 1)[0] == "Quill"
    assert discover(cards, "Atlas", "write", 3)[0] == "Nova"
    cards["Nova"]["stopped"] = True
    assert discover(cards, "Atlas", "write", 3)[0] == "Quill"
    assert discover(cards, "Atlas", "solve", 1)[0] == "Euler"


def test_persistence(tmp_path):
    hub = Store(tmp_path)
    args = sign(hub.keys["Atlas"], hub.cards["Atlas"], "plan", "1", {"count": 5})
    with hub.tx():
        hub.accept("Atlas", "plan", "1", *args)
    hub.db.close()
    hub = Store(tmp_path)
    with pytest.raises(ValueError, match="Already"), hub.tx():
        hub.accept("Atlas", "plan", "1", *args)
    assert verify(hub.cards["Atlas"], *args, "assemble", "1")
    assert verify(hub.cards["Quill"], *args, "plan", "1")
