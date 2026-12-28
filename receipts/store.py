import json
import sqlite3
import time
from contextlib import contextmanager
from pathlib import Path
from threading import RLock

from .core import breakdown
from .identity import ROSTER, provision, verify

SCHEMA = """
CREATE TABLE IF NOT EXISTS usage_log(run INTEGER, attempt INTEGER, role TEXT, model TEXT, tokens INTEGER, stamp REAL, PRIMARY KEY(run,attempt));
CREATE TABLE IF NOT EXISTS documents(id TEXT PRIMARY KEY, title TEXT, pages TEXT);
CREATE TABLE IF NOT EXISTS cards(name TEXT PRIMARY KEY, card TEXT, stopped INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS control(id INTEGER PRIMARY KEY, paused INTEGER DEFAULT 0);
INSERT OR IGNORE INTO control VALUES(1,0);
CREATE TABLE IF NOT EXISTS runs(id INTEGER PRIMARY KEY, status TEXT, options TEXT, result TEXT, created REAL);
CREATE TABLE IF NOT EXISTS events(id INTEGER PRIMARY KEY, run INTEGER, actor TEXT, title TEXT, reason TEXT, stamp REAL);
CREATE TABLE IF NOT EXISTS contracts(id TEXT PRIMARY KEY, run INTEGER, buyer TEXT, worker TEXT, action TEXT,
    status TEXT, expires REAL);
CREATE TABLE IF NOT EXISTS evidence(nonce TEXT PRIMARY KEY, actor TEXT, envelope TEXT, signature TEXT);
CREATE TABLE IF NOT EXISTS faults(contract TEXT PRIMARY KEY, agent TEXT, reason TEXT);
CREATE TABLE IF NOT EXISTS receipts(contract TEXT PRIMARY KEY, buyer TEXT, worker TEXT, run INTEGER);
CREATE TABLE IF NOT EXISTS exams(agent TEXT PRIMARY KEY, passed INTEGER);
"""


class Store:
    def __init__(self, root, roster=ROSTER, postgres=None, material=None):
        self.lock = RLock()
        if postgres is None:
            if root is None and material is not None:
                database = ":memory:"
            else:
                root = Path(root)
                root.mkdir(exist_ok=True, parents=True)
                database = root / "ledger.sqlite"
            self.db = sqlite3.connect(database, check_same_thread=False)
            self.db.row_factory = sqlite3.Row
        else:
            self.db = postgres
        self.keys, self.cards = provision(root, roster, material)
        with self.tx() as db:
            db.executescript(SCHEMA)
            for name, card in self.cards.items():
                db.execute(
                    "INSERT OR IGNORE INTO cards(name,card) VALUES(?,?)",
                    (name, json.dumps(card)),
                )
                if (
                    json.loads(
                        db.execute(
                            "SELECT card FROM cards WHERE name=?", (name,)
                        ).fetchone()[0]
                    )
                    != card
                ):
                    raise RuntimeError(
                        "Card changed since enrollment. Restore the matching runtime directory."
                    )
            for r in db.execute(
                "SELECT id FROM runs WHERE status='Running'"
            ).fetchall():
                self.cancel(r[0], "Process restarted")

    @contextmanager
    def tx(self):
        with self.lock, self.db:
            yield self.db

    def event(self, run, actor, title, reason):
        self.db.execute(
            "INSERT INTO events VALUES(NULL,?,?,?,?,?)",
            (run, actor, title, reason, time.time()),
        )

    def profiles(self):
        db = self.db
        owners = {name: c["owner"] for name, c in self.cards.items()}
        jobs = {r[0]: (r[1], r[2]) for r in db.execute("SELECT * FROM receipts")}
        faults = dict(db.execute("SELECT agent,count(*) FROM faults GROUP BY agent"))
        exams = {r[0] for r in db.execute("SELECT agent FROM exams WHERE passed=1")}
        parts = breakdown(owners, "Atlas", exams, jobs, faults)
        return {
            name: dict(
                self.cards[name],
                **parts[name],
                stopped=bool(stop),
                jobs=sum(v == name for _, v in jobs.values()),
            )
            for name, stop in db.execute("SELECT name,stopped FROM cards")
        }

    def cancel(self, run, why, status="Stopped"):
        self.db.execute("UPDATE runs SET status=? WHERE id=?", (status, run))
        self.db.execute(
            "UPDATE contracts SET status='Cancelled' WHERE run=? AND status='Open'",
            (run,),
        )
        self.event(run, "Hub", status, why)

    def accept(self, name, action, contract, msg, sig):
        # Called only by the coordinator inside the same transaction as the state change.
        db = self.db
        if verify(self.cards[name], msg, sig, action, contract):
            raise ValueError("Signed action rejected")
        if (
            db.execute("SELECT paused FROM control").fetchone()[0]
            or self.profiles()[name]["stopped"]
        ):
            raise ValueError("Agent stopped")
        if action not in ("plan", "hire", "assemble"):
            job = db.execute(
                "SELECT * FROM contracts WHERE id=?", (contract,)
            ).fetchone()
            if (
                not job
                or job["worker"] != name
                or job["action"] != action
                or job["status"] != "Open"
                or job["expires"] < time.time()
            ):
                raise ValueError("Contract is no longer eligible")
        try:
            db.execute(
                "INSERT INTO evidence VALUES(?,?,?,?)",
                (msg["nonce"], name, json.dumps(msg), sig),
            )
        except sqlite3.IntegrityError as error:
            raise ValueError("Already recorded") from error
        return msg["payload"]
