"""Supabase Auth and per-teacher PostgreSQL storage for a single Render worker."""

import os
import secrets
import time
import uuid
from threading import RLock

import httpx
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.kdf.hkdf import HKDF
from fastapi import HTTPException
from psycopg import sql
from psycopg_pool import ConnectionPool

from .hub import Hub


class Record(tuple):
    def keys(self):
        return self.names

    def __getitem__(self, key):
        return super().__getitem__(
            self.names.index(key) if isinstance(key, str) else key
        )


def records(cursor):
    names = [c.name for c in cursor.description or ()]

    def make(values):
        record = Record(values)
        record.names = names
        return record

    return make


class Postgres:
    """Translate the ledger's small fixed set of SQLite idioms, never user SQL."""

    def __init__(self, pool, tenant):
        self.pool = pool
        self.schema = sql.Identifier("receipts_" + uuid.UUID(tenant).hex)

    def __enter__(self):
        self.ctx = self.pool.connection()
        self.conn = self.ctx.__enter__()
        try:
            self.conn.execute(
                sql.SQL("SET LOCAL search_path TO {}, pg_catalog").format(self.schema)
            )
            return self
        except Exception as error:
            self.__exit__(type(error), error, error.__traceback__)
            raise

    def __exit__(self, *args):
        return self.ctx.__exit__(*args)

    def executescript(self, script):
        self.conn.execute(sql.SQL("CREATE SCHEMA IF NOT EXISTS {}").format(self.schema))
        for statement in script.split(";"):
            if statement.strip():
                self.execute(statement.strip())

    def execute(self, query, args=()):
        query = query.replace("?", "%s").replace(" REAL", " DOUBLE PRECISION")
        query = query.replace(
            "runs(id INTEGER PRIMARY KEY", "runs(id BIGSERIAL PRIMARY KEY"
        )
        query = query.replace(
            "events(id INTEGER PRIMARY KEY", "events(id BIGSERIAL PRIMARY KEY"
        )
        query = query.replace("VALUES(NULL,", "VALUES(DEFAULT,")
        query = query.replace(
            "json_array_length(pages)", "json_array_length(pages::json)"
        )
        query = query.replace("ORDER BY rowid DESC", "ORDER BY ctid DESC")
        if "INSERT OR IGNORE" in query:
            query = (
                query.replace("INSERT OR IGNORE", "INSERT") + " ON CONFLICT DO NOTHING"
            )
        if query.startswith(
            (
                "UPDATE control SET paused",
                "UPDATE cards SET stopped",
                "INSERT INTO exams",
            )
        ):
            args = tuple(int(x) if type(x) is bool else x for x in args)
        return self.conn.cursor(row_factory=records).execute(query, args)


DEMO_EMAIL = "teacher@gmail.com"


class Teachers:
    def __init__(self, url, key, emails, secret, pool):
        self.url = url.rstrip("/")
        self.key = key
        self.allowed = {s.strip().lower() for s in emails.split(",") if s.strip()}
        self.secret = secret.encode()
        if (
            not self.allowed
            or len(self.secret) < 32
            or not self.url.startswith("https://")
        ):
            raise ValueError(
                "Configure teacher access and a stable application secret."
            )
        self.pool = pool
        self.lock = RLock()
        self.hubs = {}
        self.sessions = {}
        self.demos = {}  # Guest tokens never resolve to a Supabase identity.

    @classmethod
    def configured(cls):
        pool = ConnectionPool(
            os.environ["DATABASE_URL"],
            min_size=0,
            max_size=4,
            timeout=15,
            kwargs={"sslmode": "require", "prepare_threshold": None},
            check=ConnectionPool.check_connection,
        )
        return cls(
            os.environ["SUPABASE_URL"],
            os.environ["SUPABASE_PUBLISHABLE_KEY"],
            os.environ["TEACHER_EMAILS"],
            os.environ["APP_SECRET"],
            pool,
        )

    def _prune_demos(self):
        now = time.monotonic()
        for token, (expiry, _) in list(self.demos.items()):
            if expiry <= now:
                self.logout(token)

    def demo(self, email):
        if email.strip().lower() != DEMO_EMAIL or DEMO_EMAIL not in self.allowed:
            raise HTTPException(403, "Use the demo email or choose private sign-in.")
        with self.lock:
            self._prune_demos()
            if len(self.demos) >= 32:
                raise HTTPException(429, "All demo spaces are in use. Try again later.")
            guest = Hub(None, material=secrets.token_bytes(32))
            guest.is_demo = True
            token = secrets.token_urlsafe(32)
            self.demos[token] = (time.monotonic() + 3600, guest)
            return token

    def logout(self, token):
        with self.lock:
            self.sessions.pop(token, None)
            demo = self.demos.pop(token, None)
            if demo:
                # Cancel outstanding work. The in-memory database lives only
                # until the last in-flight request or worker releases the hub.
                demo[1].control("All", True)

    def login(self, email, password):
        denied = HTTPException(401, "Sign-in failed. Use an invited teacher account.")
        if email.strip().lower() not in self.allowed:
            raise denied
        try:
            resp = httpx.post(
                self.url + "/auth/v1/token?grant_type=password",
                headers={"apikey": self.key},
                json={"email": email.strip(), "password": password},
                timeout=15,
                trust_env=False,
            )
            if resp.status_code != 200:
                raise denied
            user = resp.json()["user"]
            if user["email"].lower() != email.strip().lower() or not user.get(
                "email_confirmed_at"
            ):
                raise denied
            tenant = str(uuid.UUID(user["id"]))
        except (httpx.HTTPError, KeyError, ValueError, TypeError):
            raise denied from None
        token = secrets.token_urlsafe(32)
        with self.lock:
            now = time.time()
            self.sessions = {s: t for s, t in self.sessions.items() if t[0] > now}
            self.sessions[token] = (now + 3600, tenant)
        return token

    def resolve(self, token):
        with self.lock:
            self._prune_demos()
            if token in self.demos:
                return self.demos[token][1]
            expiry, tenant = self.sessions.get(token, (0, None))
            if expiry <= time.time():
                return None
            if tenant not in self.hubs:
                material = HKDF(
                    algorithm=hashes.SHA256(),
                    length=32,
                    salt=tenant.encode(),
                    info=b"receipts/v4",
                ).derive(self.secret)
                self.hubs[tenant] = Hub(
                    None, postgres=Postgres(self.pool, tenant), material=material
                )
            return self.hubs[tenant]
