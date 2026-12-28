"""One local coordinator. Work outside the lock, commit decisions inside it."""

import json
import time
from threading import Thread

from . import agents
from .core import calibration, verdict, writer_check
from .identity import ROSTER, discover, sign
from .store import Store


class Halted(Exception):
    pass


class Hub(Store):
    is_demo = False

    def __init__(self, root, delay=1.4, roster=ROSTER, **storage):
        super().__init__(root, roster, **storage)
        self.delay = delay
        with self.tx() as db:
            for name in self.cards:
                if self.cards[name]["role"] in {"Writer", "Solver"}:
                    db.execute(
                        "INSERT OR IGNORE INTO exams VALUES(?,?)",
                        (name, agents.exam(self.cards[name]["role"])),
                    )

    def state(self):
        with self.tx() as db:

            def records(query):
                return [dict(row) for row in db.execute(query)]

            runs = records("SELECT * FROM runs ORDER BY id DESC LIMIT 30")
            for r in runs:
                r["result"] = json.loads(r["result"]) if r["result"] else None
                r["options"] = json.loads(r["options"])
            cards = self.profiles()
            preview = {}
            ordinal = runs[0]["id"] + 1 if runs else 1
            for role in ("extract", "write", "verify", "coach"):
                try:
                    preview[role] = discover(cards, "Atlas", role, ordinal)[0]
                except ValueError:
                    preview[role] = None
            return {
                "preview": preview,
                "cards": cards,
                "usage": records(
                    "SELECT * FROM usage_log ORDER BY stamp DESC LIMIT 60"
                ),
                "documents": records(
                    "SELECT id,title,json_array_length(pages) AS count FROM documents ORDER BY rowid DESC"
                ),
                "runs": runs,
                "paused": bool(db.execute("SELECT paused FROM control").fetchone()[0]),
                "events": records("SELECT * FROM events ORDER BY id DESC LIMIT 160"),
                "jobs": records(
                    "SELECT * FROM contracts ORDER BY rowid DESC LIMIT 150"
                ),
                "faults": records("SELECT * FROM faults"),
                "receipts": records("SELECT * FROM receipts"),
            }

    def control(self, name, stop):
        with self.tx() as db:
            if name == "All":
                db.execute("UPDATE control SET paused=?", (stop,))
                if not stop:
                    db.execute("UPDATE cards SET stopped=0")
            elif name in self.cards:
                db.execute("UPDATE cards SET stopped=? WHERE name=?", (stop, name))
            else:
                raise ValueError("Unknown agent")
            self.event(
                None,
                "Teacher",
                name + (" stopped" if stop else " resumed"),
                "Updated human controls",
            )
            for active in (
                db.execute(
                    "SELECT id FROM runs WHERE status IN ('Running','Review')"
                ).fetchall()
                if stop
                else []
            ):
                involved = db.execute(
                    "SELECT 1 FROM contracts WHERE run=? AND worker=?",
                    (active[0], name),
                ).fetchone()
                if name in ("All", "Atlas") or involved:
                    self.cancel(
                        active[0],
                        "Teacher stopped " + name + ". Pending work discarded.",
                    )

    def check(self, rid):
        if (
            self.db.execute("SELECT status FROM runs WHERE id=?", (rid,)).fetchone()[0]
            != "Running"
        ):
            raise Halted

    def signed(self, who, action, cid, payload):
        return self.accept(
            who,
            action,
            cid,
            *sign(self.keys[who], self.cards[who], action, cid, payload),
        )

    def start(self, theme="School", peer=False, model=False, background=True):
        if theme not in agents.THEMES:
            raise ValueError("Unsupported theme")
        options = {"theme": theme, "peer": peer, "model": model}
        return self.launch(options, background)

    def launch(self, options, background=True):
        with self.tx() as db:
            if (
                self.is_demo
                and db.execute("SELECT count(*) FROM runs").fetchone()[0] >= 5
            ):
                raise ValueError("This demo has reached its five-assessment limit.")
            if db.execute("SELECT 1 FROM runs WHERE status='Running'").fetchone():
                raise ValueError("One assessment is already running")
            rid = db.execute(
                "INSERT INTO runs VALUES(NULL,'Running',?,NULL,?) RETURNING id",
                (json.dumps(options), time.time()),
            ).fetchone()[0]
            self.signed("Atlas", "plan", str(rid), options)
            self.event(
                rid,
                "Atlas",
                "Assessment planned" if "document" in options else "Quiz planned",
                options["theme"]
                + (
                    " · textbook assessment"
                    if "document" in options
                    else " · five unique two-step equations"
                ),
            )
        if background:
            Thread(target=self.execute, args=(rid, options), daemon=True).start()
        else:
            self.execute(rid, options)
        return rid

    def hire(self, rid, buyer, action, exclude=()):
        with self.tx() as db:
            self.check(rid)
            name, log = discover(self.profiles(), buyer, action, rid, exclude)
            cid = f"Q{rid:03}-{action}-{name}"
            self.signed(buyer, "hire", cid, dict(worker=name, action=action, **log))
            db.execute(
                "INSERT INTO contracts VALUES(?,?,?,?,?,'Open',?)",
                (cid, rid, buyer, name, action, time.time() + 1800),
            )
            self.event(
                rid,
                buyer,
                f"{name} selected to {action}",
                log["rule"]
                + ". "
                + " · ".join(
                    f"{k} — {v}"
                    for k, v in log["candidates"].items()
                    if v != "Different role"
                ),
            )
            return name, cid

    def reject(self, rid, name, cid, reason):
        before = self.profiles()
        self.db.execute("UPDATE contracts SET status='Failed' WHERE id=?", (cid,))
        self.db.execute("INSERT INTO faults VALUES(?,?,?)", (cid, name, reason))
        after = self.profiles()
        changes = [
            f"{n} {a['score']:g} → {after[n]['score']:g}"
            for n, a in before.items()
            if a["score"] != after[n]["score"]
        ]
        self.event(
            rid,
            "Referee",
            name + " failed verification",
            reason + " " + ", ".join(changes),
        )

    def execute(self, rid, opt):
        try:
            if "document" in opt:
                from .assessment import assess

                assess(self, rid, opt)
            else:
                self.workflow(rid, opt)
        except Halted:
            return
        except Exception as e:  # noqa: BLE001 - background boundary must close every unfinished run
            with self.tx():
                if (
                    self.db.execute(
                        "SELECT status FROM runs WHERE id=?", (rid,)
                    ).fetchone()[0]
                    == "Running"
                ):
                    reason = (
                        str(e)
                        if isinstance(e, ValueError)
                        else type(e).__name__ + ". Check local model or service."
                    )
                    self.cancel(rid, reason, "Held")

    def draft(self, writer, theme, rid):
        return agents.write(theme, rid)

    def workflow(self, rid, opt):
        skipped = []
        while True:
            writer, wc = self.hire(rid, "Atlas", "write", skipped)
            time.sleep(self.delay)
            rows = self.draft(writer, opt["theme"], rid)
            if opt["model"]:
                rows = agents.rewrite(rows)
            with self.tx():
                self.check(rid)
                rows = self.signed(writer, "write", wc, rows)
                problem = writer_check(rows)
                if not problem:
                    self.event(
                        rid,
                        writer,
                        "Questions submitted",
                        "Five distinct equations. Keys withheld from solvers.",
                    )
                    break
                self.reject(rid, writer, wc, problem)
                skipped.append(writer)
        approved = [wc]
        previous = []
        for action in ["solve", "review"] if opt["peer"] else ["solve"]:
            while True:
                worker, cid = self.hire(
                    rid, "Atlas" if action == "solve" else writer, action, previous
                )
                time.sleep(self.delay)
                # The worker sees only prose, including a known-answer question.
                known = [4, 3, 4 * (rid % 13 + 3) + 3]
                slot = rid % 6
                texts = [r["text"] for r in rows]
                texts.insert(slot, agents.story(known, "pens", rid % 3))
                answers = [agents.solve(t) for t in texts]
                with self.tx():
                    self.check(rid)
                    answers = list(self.signed(worker, action, cid, answers))
                    if len(answers) != 6 or any(a is None for a in answers):
                        raise ValueError(
                            "Incomplete evidence. Teacher review required."
                        )
                    check = calibration([known], [answers.pop(slot)])
                    previous.append(worker)
                    if check == "FAILED":
                        self.reject(
                            rid, worker, cid, "Incorrect answer on a known item."
                        )
                        continue
                    if check != "VERIFIED" or any(
                        verdict(r["q"], r["key"], a) != "VERIFIED"
                        for r, a in zip(rows, answers)
                    ):
                        raise ValueError(
                            "Disputed story. No automatic penalty or credit."
                        )
                    approved.append(cid)
                    self.event(
                        rid,
                        worker,
                        "Independent check passed",
                        "Five answers matched and calibration passed.",
                    )
                    break
        time.sleep(self.delay)
        self.finish(rid, approved, rows, opt)

    def finish(self, rid, approved, rows, opt, transaction=True):
        from contextlib import nullcontext

        with self.tx() if transaction else nullcontext(self.db) as db:
            self.check(rid)
            db.execute("UPDATE runs SET options=? WHERE id=?", (json.dumps(opt), rid))
            self.signed("Atlas", "assemble", str(rid), approved)
            for cid in approved:
                job = db.execute(
                    "SELECT * FROM contracts WHERE id=?", (cid,)
                ).fetchone()
                if job["status"] != "Open" or job["expires"] < time.time():
                    raise ValueError("Expired contract")
                db.execute(
                    "INSERT INTO receipts VALUES(?,?,?,?)",
                    (cid, job["buyer"], job["worker"], rid),
                )
                db.execute("UPDATE contracts SET status='Verified' WHERE id=?", (cid,))
            db.execute(
                "UPDATE runs SET status='Verified', result=? WHERE id=?",
                (json.dumps(rows), rid),
            )
            self.event(
                rid,
                "Atlas",
                "Assessment released",
                f"{len(approved)} verified contracts. Teacher key available.",
            )
