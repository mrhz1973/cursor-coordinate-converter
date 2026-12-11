"""Non-production loopback fixture for byte publication and static-surface tests.

Runs only in an unprivileged process. Fixed temporary directory owned by the
test, no configurable destination, no SSH, service manager or administrator
operations. Tests real pinned Git blobs without executing their HTML or JS.
Not a publisher, production web server, installer or Linux privilege test.
"""
from pathlib import Path
import hashlib
import http.client
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import os
import subprocess
import tempfile
import threading
import unittest
from urllib.parse import urlsplit

import publication_model as model

ROOT = Path(__file__).resolve().parents[3]
BASE = "02b5a7b80305057300b66047eaa940a59127281e"
SOURCE = "233ac011228d39ec6dfe1bf68bc461d5920d8ce8"
OLD_HASH = "40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960"
NEW_HASH = "ed5878f9d37eecc4aa4309bc7fed51609904e5636558a3da838ba0c9f39cb9d0"
RUNTIME = "coordinate_converter Claude.html"
HTTP_PATH = "/coordinate_converter%20Claude.html"
ASSETS = {
    "assets/coverage-tiles.svg": (
        1276, "881f1a0a5b5190428b68dced4869af5af6c2933f300afa3481632a287c2e935e", "image/svg+xml"),
    "assets/measure-distance.svg": (
        827, "c16fe0ec3dfa190f276bb91e1b35743eda963d569f1ffd887e1cd17c471edd47", "image/svg+xml"),
    "assets/measure-polygon.png": (
        57884, "0023737969b9bd853684f90ef0398ae60cd1cc42ef0af0cd2c25d4ec02cc8675", "image/png"),
    "assets/waypoint-map.png": (
        57892, "cb894d71d47392fdfde43177d45994e648fae4555ca3b7b09749bab074021b8d", "image/png"),
}


def sha(data):
    return hashlib.sha256(data).hexdigest()


def blob(commit, path, size, digest):
    data = subprocess.check_output(
        ["git", "-C", str(ROOT), "show", commit + ":" + path])
    if len(data) != size or sha(data) != digest:
        raise AssertionError("pinned fixture blob mismatch: " + path)
    return data


class FixtureTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        if hasattr(os, "geteuid") and os.geteuid() == 0:
            raise RuntimeError("unprivileged fixture only")
        cls.old = blob(BASE, RUNTIME, 11557899, OLD_HASH)
        cls.new = blob(SOURCE, RUNTIME, 11562774, NEW_HASH)
        cls.assets = {}
        for path, (size, digest, _) in ASSETS.items():
            old = blob(BASE, path, size, digest)
            new = blob(SOURCE, path, size, digest)
            if old != new:
                raise AssertionError("compatibility fixture mismatch")
            cls.assets[path] = old

    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix="tmar-gis-http-fixture-")
        self.addCleanup(self.temp.cleanup)
        root = Path(self.temp.name)
        self.public = root / "public"
        self.private = root / "private"
        self.public.mkdir()
        self.private.mkdir(mode=0o700)
        self.active = self.public / RUNTIME
        self.active.write_bytes(self.old)
        self.backup = self.private / "baseline.html"
        self.backup.write_bytes(self.old)
        self.staged = self.private / "candidate.html"
        (self.private / "candidate.json").write_text('{"synthetic":true}')
        for path, data in self.assets.items():
            dest = self.public / path
            dest.parent.mkdir(exist_ok=True)
            dest.write_bytes(data)
        # The handler cannot resolve arbitrary user-supplied file paths.
        routes = {
            HTTP_PATH: (self.active, "text/html"),
            "/gis": (self.active, "text/html"),  # fixture alias; not real TLS/Nginx
        }
        routes.update({"/" + path: (self.public / path, ASSETS[path][2])
                       for path in self.assets})
        assert set(routes) == set(model.COMPAT_ASSETS) | {HTTP_PATH, "/gis"}

        class Handler(BaseHTTPRequestHandler):
            def log_message(self, *args):
                pass

            def do_GET(self):
                self.respond(False)

            def do_HEAD(self):
                self.respond(True)

            def do_POST(self):
                self.send_error(405)

            def respond(self, head):
                # Only canonical literal paths; query is independent of the file.
                try:
                    url = urlsplit(self.path)
                except ValueError:
                    self.send_error(400)
                    return
                if url.scheme or url.netloc or not model.static_route(self.command, url.path):
                    self.send_error(404)
                    return
                path, mime = routes[url.path]
                data = path.read_bytes()
                self.send_response(200)
                self.send_header("Content-Type", mime)
                self.send_header("Content-Length", str(len(data)))
                self.end_headers()
                if not head:
                    self.wfile.write(data)

        self.server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
        self.thread = threading.Thread(target=self.server.serve_forever,
                                       kwargs={"poll_interval": 0.02}, daemon=True)
        self.thread.start()
        self.addCleanup(self.close_server)

    def close_server(self):
        self.server.shutdown()
        self.server.server_close()
        self.thread.join(timeout=2)

    def request(self, method, path):
        c = http.client.HTTPConnection("127.0.0.1", self.server.server_port, timeout=10)
        try:
            c.request(method, path)
            r = c.getresponse()
            return r.status, dict(r.getheaders()), r.read()
        finally:
            c.close()

    def assert_body(self, path, expected):
        status, headers, body = self.request("GET", path)
        self.assertEqual(status, 200)
        self.assertEqual(int(headers["Content-Length"]), len(expected))
        self.assertEqual(len(body), len(expected))
        self.assertEqual(sha(body), sha(expected))

    def switch_fixture(self, data, expected_hash, expected_active):
        # Fixed test paths only; no callable production publish adapter.
        if sha(self.active.read_bytes()) != expected_active:
            raise AssertionError("fixture baseline mismatch")
        if sha(data) != expected_hash:
            raise AssertionError("fixture candidate mismatch")
        self.assertEqual(sha(self.backup.read_bytes()), OLD_HASH)
        with self.staged.open("xb") as f:
            f.write(data)
            f.flush()
            os.fsync(f.fileno())
        self.assertEqual(sha(self.staged.read_bytes()), expected_hash)
        os.replace(self.staged, self.active)

    def test_baseline_get(self):
        self.assert_body(HTTP_PATH, self.old)
        self.assert_body("/gis?v=40e2c85f", self.old)

    def test_head(self):
        status, headers, body = self.request("HEAD", HTTP_PATH)
        self.assertEqual((status, len(body)), (200, 0))
        self.assertEqual(int(headers["Content-Length"]), len(self.old))

    def test_four_assets(self):
        for path, data in self.assets.items():
            self.assert_body("/"+path, data)

    def test_private_and_unlisted_paths_denied(self):
        for path in ("/", "/docs/README.md", "/.git/config", "/private/baseline.html",
                     "/candidate.json", "/assets/", "/assets/other.png",
                     "/assets/../docs/README.md", "/%2e%2e/private/baseline.html"):
            with self.subTest(path=path):
                self.assertEqual(self.request("GET", path)[0], 404)

    def test_post_rejected(self):
        self.assertEqual(self.request("POST", "/gis")[0], 405)

    def test_switch_real_candidate(self):
        self.switch_fixture(self.new, NEW_HASH, OLD_HASH)
        self.assert_body(HTTP_PATH, self.new)
        self.assert_body("/gis?v=ed5878f9", self.new)
        self.assertEqual(sha(self.backup.read_bytes()), OLD_HASH)
        for path, data in self.assets.items():
            self.assert_body("/"+path, data)

    def test_rollback_real_baseline(self):
        self.switch_fixture(self.new, NEW_HASH, OLD_HASH)
        # Exercise a deliberate restore of the exact baseline; failure-to-
        # rollback decisions are tested separately in the reference model.
        self.switch_fixture(self.backup.read_bytes(), OLD_HASH, NEW_HASH)
        self.assert_body(HTTP_PATH, self.old)
        self.assert_body("/gis", self.old)

    def test_tampered_candidate_stops(self):
        with self.assertRaises(AssertionError):
            self.switch_fixture(self.new+b"x", NEW_HASH, OLD_HASH)
        self.assert_body(HTTP_PATH, self.old)

    def test_wrong_baseline_stops(self):
        with self.assertRaises(AssertionError):
            self.switch_fixture(self.new, NEW_HASH, NEW_HASH)
        self.assert_body(HTTP_PATH, self.old)

    def test_existing_staging_stops(self):
        self.staged.write_bytes(b"unrelated fixture")
        with self.assertRaises(FileExistsError):
            self.switch_fixture(self.new, NEW_HASH, OLD_HASH)
        self.assertEqual(self.staged.read_bytes(), b"unrelated fixture")
        self.assert_body(HTTP_PATH, self.old)

    def test_docs_changes_do_not_change_public_bytes(self):
        path = self.private / "README.md"
        path.write_text("documentation")
        path.rename(self.private / "GUIDE.md")
        self.assert_body(HTTP_PATH, self.old)
        self.switch_fixture(self.new, NEW_HASH, OLD_HASH)
        self.assert_body(HTTP_PATH, self.new)


if __name__ == "__main__":
    unittest.main(verbosity=2)
