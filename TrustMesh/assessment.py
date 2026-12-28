"""Orchestrate model calls outside transactions. All credit commits together."""

import json
import random

from . import inference as ai
from .documents import passages


def source(hub, ident):
    with hub.tx() as db:
        doc = db.execute("SELECT * FROM documents WHERE id=?", (ident,)).fetchone()
        if not doc:
            raise ValueError("Select an available textbook.")
        return doc["title"], json.loads(doc["pages"])


def assess(hub, rid, opt):
    def log(actor, title, reason):
        with hub.tx():
            hub.check(rid)
            hub.event(rid, actor, title, reason)

    def submit(name, action, cid, data):
        with hub.tx():
            hub.check(rid)
            hub.signed(name, action, cid, data)

    researcher, rc = hub.hire(rid, "Atlas", "extract")
    _, pages = source(hub, opt["document"])
    pool = passages(pages, opt["focus"])
    count = opt["count"]
    if len(pool) < count:
        raise ValueError(
            f"Only {len(pool)} distinct passages. Ask for fewer questions or upload a longer chapter."
        )
    rng = random.Random(rid)
    rng.shuffle(pool)
    pool.sort(key=lambda p: -p["weight"])
    submit(
        researcher,
        "extract",
        rc,
        {"document": opt["document"], "passages": pool[: count * 6]},
    )
    log(
        researcher,
        "Evidence indexed",
        f"{len(pool)} distinct passages on {len(pages)} pages. Topic matches considered first.",
    )
    writer, wc = hub.hire(rid, "Atlas", "write")
    verifier, vc = hub.hire(rid, "Atlas", "verify")
    approved = [rc, wc, vc]
    rows = []
    used = set()
    levels = (
        ["Easy"] * opt["easy"]
        + ["Medium"] * (count - opt["easy"] - opt["hard"])
        + ["Hard"] * opt["hard"]
    )
    cursor = 0
    if opt.get("provider") == "openrouter":
        from .router import generate

        rows = generate(
            hub, rid, opt, pool, pages, levels, writer, wc, verifier, vc, log, submit
        )
    for i, level in enumerate(levels if not rows else []):
        mcq = opt["format"] == "Multiple choice" or (
            opt["format"] == "Mixed" and i % 2 == 0
        )
        for attempt in range(1, 7):
            while pool[cursor % len(pool)]["quote"] in used:
                cursor += 1
            passage = pool[cursor % len(pool)]
            cursor += 1
            seed = rid * 1000 + i * 10 + attempt
            log(
                writer,
                f"Writing question {i + 1} of {count}",
                f"{level} target · page {passage['page']} · draft {attempt}",
            )
            row, why = ai.candidate(passage, pages, level, opt, mcq, seed, rows)
            if row:
                submit(
                    writer, "write", wc, {"index": i, "attempt": attempt, "item": row}
                )
                log(
                    verifier,
                    "Blind verification",
                    f"Question {i + 1} · cited page {row['page']} · writer key withheld",
                )
                answer = ai.blind(row["quote"], row["text"], row["choices"], seed)
                submit(
                    verifier,
                    "verify",
                    vc,
                    {"index": i, "attempt": attempt, "answer": answer},
                )
                if (
                    ai.norm(answer) == ai.norm(row["key"])
                    and ai.norm(answer) != "unknown"
                ):
                    row.update(
                        blind=answer, writer=writer, verifier=verifier, attempts=attempt
                    )
                    rows.append(row)
                    used.add(row["quote"])
                    log(
                        "Referee",
                        f"Question {i + 1} accepted",
                        "Quote located. Answer in source and blind response matched.",
                    )
                    break
                why = "Independent answer did not match"
            log("Referee", "Draft withheld", why + ". No penalty.")
        else:
            raise ValueError(
                f"Could not verify item {i + 1}. Review the source or request fewer items. No credit issued."
            )
    coach, cc = hub.hire(rid, "Atlas", "coach")
    tips = [
        f"Revisit page {r['page']} for item {i}. Cover the answer and underline the words supporting your choice."
        if r["choices"]
        else f"Reread page {r['page']} for item {i}. Summarize the quoted sentence in your own words."
        for i, r in enumerate(rows, 1)
    ]
    submit(coach, "coach", cc, tips)
    opt["tips"] = tips
    opt.setdefault("model", ai.MODEL)
    log(
        coach,
        "Revision guide ready",
        "Page-specific practice prompts for each question.",
    )
    with hub.tx() as db:
        hub.check(rid)
        opt["pending"] = approved + [cc]
        db.execute(
            "UPDATE runs SET status='Review',result=?,options=? WHERE id=?",
            (json.dumps(rows), json.dumps(opt), rid),
        )
        hub.event(
            rid,
            "Atlas",
            "Teacher review needed",
            "No points awarded yet. Check the wording, choices and cited facts before release.",
        )


def decide(hub, rid, approve):
    import time

    with hub.tx() as db:
        run = db.execute(
            "SELECT * FROM runs WHERE id=? AND status='Review'", (rid,)
        ).fetchone()
        if not run:
            raise ValueError("This draft is no longer awaiting review.")
        if not approve:
            hub.cancel(
                rid, "Teacher declined the draft. No points or penalties.", "Declined"
            )
            return
        opt = json.loads(run["options"])
        approved = opt.pop("pending")
        if db.execute(
            "SELECT 1 FROM contracts WHERE run=? AND expires<?", (rid, time.time())
        ).fetchone():
            hub.cancel(rid, "Review window expired. Generate a new assessment.", "Held")
            return
        db.execute("UPDATE runs SET status='Running' WHERE id=?", (rid,))
        hub.event(
            rid, "Teacher", "Approved", "Teacher released the reviewed assessment."
        )
        hub.finish(rid, approved, json.loads(run["result"]), opt, transaction=False)
