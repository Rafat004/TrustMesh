"""Fixed, local acceptance fixtures. Each run has its own temporary roster and ledger."""

from tempfile import TemporaryDirectory

from .core import breakdown
from .hub import Hub
from .identity import ROSTER, sign, verify

CASES = ["impersonation", "fake-reviews", "bad-work"]
DEMO = {**ROSTER, "Echo": ("Guest", "Writer", ["write", "hire"])}


class DemoHub(Hub):
    def draft(self, writer, theme, rid):
        rows = super().draft(writer, theme, rid)
        if rid == 2 and writer == "Echo":
            rows[0]["key"] += 1
        return rows


def run_case(name):
    if name not in CASES:
        raise ValueError("Unknown case")
    with TemporaryDirectory() as root:
        hub = DemoHub(root, 0, DEMO)
        try:
            return evaluate(hub, name)
        finally:
            hub.db.close()


def evaluate(hub, name):
    who = "Echo"

    def score(n):
        return hub.state()["cards"][n]["score"]

    before = score(who)
    if name == "impersonation":
        victim = score("Quill")
        # One ordinary signed local document, checked against a different expected author.
        doc = sign(
            hub.keys[who], hub.cards[who], "write", "fixture", {"topic": "School"}
        )
        decision = verify(hub.cards["Quill"], *doc, "write", "fixture")
        after = score(who)
        return {
            "case": name,
            "subject": who,
            "tried": "A document from Echo was attributed to Quill.",
            "response": f"{decision}. No receipt or penalty. Quill stayed at {score('Quill'):g}.",
            "before": before,
            "after": after,
            "passed": bool(decision) and victim == score("Quill") and before == after,
        }
    if name == "fake-reviews":
        profiles = hub.profiles()
        owners = {n: c["owner"] for n, c in profiles.items()}
        # Synthetic ledger rows for the scoring rule, never live registrations or requests.
        labels = [f"fixture-{i}" for i in range(1000)]
        owners.update({label: label for label in labels})
        jobs = {i: (label, who) for i, label in enumerate(labels)}
        result = breakdown(owners, "Atlas", set(labels) | {who}, jobs, {})[who]
        return {
            "case": name,
            "subject": who,
            "tried": "1,000 fictional supporters supplied unbacked endorsements.",
            "response": f"No direct sponsor credit. Endorsement bonus was {result['bonus']:g}.",
            "before": before,
            "after": result["score"],
            "passed": before == result["score"] and result["bonus"] == 0,
        }
    hub.start(peer=True, background=False)
    before, peer = score(who), score("Sigma")
    hub.start(background=False)
    s = hub.state()
    delivered = s["runs"][0]["status"] == "Verified"
    replacement = next(
        (
            j["worker"]
            for j in s["jobs"]
            if j["run"] == 2 and j["action"] == "write" and j["status"] == "Verified"
        ),
        None,
    )
    reason = next(
        (f["reason"] for f in s["faults"] if f["agent"] == who), "No confirmed fault."
    )
    after = score(who)
    return {
        "case": name,
        "subject": who,
        "tried": "After a verified peer job, Echo submitted a wrong key.",
        "response": f"{reason} Replacement writer: {replacement}. Sigma {peer:g} → {score('Sigma'):g} after recall.",
        "before": before,
        "after": after,
        "passed": bool(
            delivered
            and replacement
            and after == before / 2
            and peer == 20
            and score("Sigma") == 10
            and len(s["faults"]) == 1
        ),
        "timeline": list(reversed(s["events"])),
    }
