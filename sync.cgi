#!/usr/bin/python3
"""Crease Strength sync endpoint and local preview server."""
import contextlib
import hashlib
import json
import os
import re
import secrets
import sqlite3
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

MAX_BODY = 5 * 1024 * 1024
ROOT = Path(__file__).resolve().parent


def database():
    os.umask(0o077)
    directory = Path(os.environ.get("CREASE_SYNC_DATA_DIR", str(Path.home() / ".crease-strength")))
    directory.mkdir(mode=0o700, exist_ok=True)
    connection = sqlite3.connect(directory / "sync.sqlite3", timeout=5)
    connection.execute(
        "CREATE TABLE IF NOT EXISTS devices (key_hash TEXT PRIMARY KEY, "
        "revision INTEGER NOT NULL DEFAULT 0, snapshot TEXT)"
    )
    return connection


def key_hash(key):
    return hashlib.sha256(key.encode("ascii")).hexdigest()


def handle(method, content_type, length, stream):
    if method != "POST":
        return 405, {"error": "Use POST for device sync."}
    if content_type.split(";")[0].strip().lower() != "application/json":
        return 415, {"error": "Device sync accepts JSON."}
    try:
        size = int(length)
        if not 0 < size <= MAX_BODY:
            return 413, {"error": "The workout history is too large for this sync request."}
        request = json.loads(stream.read(size))
        if not isinstance(request, dict):
            raise ValueError("expected object")
    except (ValueError, TypeError, UnicodeError):
        return 400, {"error": "Invalid sync request."}

    key = request.get("key")
    if not isinstance(key, str) or not re.fullmatch(r"[A-Za-z0-9_-]{43}", key):
        return 401, {"error": "The private sync key is invalid."}
    action = request.get("action")
    if action not in ("pull", "push"):
        return 400, {"error": "Unknown sync action."}
    identifier = key_hash(key)
    try:
        with contextlib.closing(database()) as connection, connection:
            account = connection.execute(
                "SELECT revision, snapshot FROM devices WHERE key_hash=?", (identifier,)
            ).fetchone()
            if account is None:
                return 401, {"error": "The private sync key is invalid."}
            if action == "pull":
                return 200, {"revision": account[0], "snapshot": json.loads(account[1]) if account[1] else None}
            snapshot = request.get("snapshot")
            revision = request.get("revision")
            if (not isinstance(snapshot, dict) or snapshot.get("format") != "crease-strength-backup"
                    or snapshot.get("version") != 1 or not isinstance(snapshot.get("history"), list)
                    or snapshot.get("active") is not None or type(revision) is not int or revision < 0):
                return 400, {"error": "Invalid workout snapshot."}
            result = connection.execute(
                "UPDATE devices SET revision=revision+1,snapshot=? WHERE key_hash=? AND revision=?",
                (json.dumps(snapshot, separators=(",", ":")), identifier, revision),
            )
            if result.rowcount != 1:
                return 409, {"error": "Another device synced first."}
            return 200, {"revision": revision + 1}
    except (OSError, sqlite3.Error):
        return 503, {"error": "The server could not access the sync database."}


def cgi():
    if os.getenv("HTTPS", "").lower() not in ("on", "1") and os.getenv("SERVER_PORT") != "443":
        status, result = 403, {"error": "Use HTTPS for device sync."}
    else:
        status, result = handle(os.getenv("REQUEST_METHOD"), os.getenv("CONTENT_TYPE", ""),
                                os.getenv("CONTENT_LENGTH"), sys.stdin.buffer)
    print(f"Status: {status}\r\nContent-Type: application/json\r\nCache-Control: no-store\r\n"
          "X-Content-Type-Options: nosniff\r\n\r\n" + json.dumps(result), end="")


class LocalHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def do_POST(self):
        if self.path != "/sync.cgi":
            self.send_error(404)
            return
        status, result = handle("POST", self.headers.get("Content-Type", ""),
                                self.headers.get("Content-Length"), self.rfile)
        body = json.dumps(result).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)


if __name__ == "__main__":
    if os.getenv("REQUEST_METHOD"):
        cgi()
    elif sys.argv[1:] == ["create-key"]:
        token = secrets.token_urlsafe(32)
        with contextlib.closing(database()) as connection, connection:
            connection.execute("INSERT INTO devices(key_hash) VALUES(?)", (key_hash(token),))
        print(token)
    elif sys.argv[1:] == ["serve"]:
        print("Crease Strength local preview at http://localhost:8080", flush=True)
        ThreadingHTTPServer(("127.0.0.1", 8080), LocalHandler).serve_forever()
    else:
        print("Run with serve or create-key.")
