"""TLS tests for the independent GIS TEST origin. Only ephemeral local keys."""
from contextlib import contextmanager
import http.client
import os
from pathlib import Path
import shutil
import ssl
import subprocess
import tempfile
import threading
import unittest

from origin import LabServer, PINS, TEST_SHA, test_snapshot as read_test, tls_context
import publication_model as m
import static_runtime as static


@contextmanager
def running(server):
    with server:
        thread = threading.Thread(target=server.serve_forever,
                                  kwargs={"poll_interval": .02}, daemon=True)
        thread.start()
        try:
            yield server
        finally:
            server.shutdown()
            thread.join()


def contexts(root):
    # Trust is confined to the SSLContext in this process. No OS trust edits.
    key, cert = root / "temporary.key", root / "temporary.crt"
    subprocess.run(["openssl", "req", "-x509", "-newkey", "ec",
                    "-pkeyopt", "ec_paramgen_curve:prime256v1", "-nodes", "-days", "1",
                    "-subj", "/CN=GIS V2 local test", "-addext", "subjectAltName=IP:127.0.0.1",
                    "-addext", "extendedKeyUsage=serverAuth",
                    "-keyout", str(key), "-out", str(cert)], check=True,
                   stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, timeout=15)
    client = ssl.SSLContext(ssl.PROTOCOL_TLS_CLIENT)
    client.load_verify_locations(cafile=str(cert))
    server = tls_context(cert, key)
    key.unlink()
    cert.unlink()
    return client, server


class OriginTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.owner = os.geteuid()
        cls.root = Path(os.environ["GIS_V2_LOCAL_PACK"])
        cls.src = cls.root / "test-340"
        cls.site = read_test(cls.src, cls.owner)
        with tempfile.TemporaryDirectory() as tmp:
            cls.client, cls.tls = contexts(Path(tmp))
        manager = running(LabServer(cls.site, cls.tls))
        cls.server = manager.__enter__()
        cls.addClassCleanup(manager.__exit__, None, None, None)
        print("TEST", cls.server.authority, "TLS local only", flush=True)

    def request(self, path, method="GET", host=None, client=None):
        c = http.client.HTTPSConnection("127.0.0.1", self.server.server_port, timeout=10,
                                        context=client or self.client)
        try:
            c.connect()
            self.assertIn(c.sock.version(), ("TLSv1.2", "TLSv1.3"))
            c.request(method, path, headers={"Host": host} if host else {})
            response = c.getresponse()
            return response.status, response.read(), response.headers
        finally:
            c.close()

    def test_six_https_routes(self):
        for route, digest in {"/gis": TEST_SHA, **PINS}.items():
            with self.subTest(route=route):
                status, data, headers = self.request(route + "?v=" + digest[:12])
                self.assertEqual((status, m.sha(data)), (200, digest))
                self.assertEqual(headers["Cache-Control"], "no-store")
                self.assertIn("connect-src 'none'", headers["Content-Security-Policy"])
                self.assertIn("geolocation=()", headers["Permissions-Policy"])
                self.assertIsNone(headers.get("Set-Cookie"))
                self.assertIsNone(headers.get("Access-Control-Allow-Origin"))
                status, body, head = self.request(route, "HEAD")
                self.assertEqual((status, body, head["Content-Length"]),
                                 (200, b"", str(len(data))))

    def test_foreign_authority_and_non_public_paths(self):
        self.assertEqual(self.request("/gis", host="other.invalid")[0], 421)
        for path in ("/", "//gis", "/docs/FRONTIER.md", "/LOCAL-ONLY.json",
                     "/assets/igm-notice.md", "/gis/", static.RUNTIME_PATH,
                     "/private/current.json", "/.git/config", "/_routing", "/gis#abc"):
            self.assertEqual(self.request(path)[0], 404, path)
        self.assertEqual(self.request("/gis", "POST")[0], 405)

    def test_untrusted_tls_rejected(self):
        with self.assertRaises(ssl.SSLCertVerificationError):
            self.request("/gis", client=ssl.SSLContext(ssl.PROTOCOL_TLS_CLIENT))

    def test_live_and_candidate_never_test(self):
        for name in ("reference-337", "candidate-339"):
            with self.assertRaisesRegex(m.Stop, "snapshot digest"):
                read_test(self.root / name, self.owner)

    def test_mutations_never_become_public(self):
        with tempfile.TemporaryDirectory() as tmp:
            public = Path(tmp) / "public"
            shutil.copytree(self.src, public)
            snap = read_test(public, self.owner)
            f = public / "assets" / "waypoint-map.png"
            f.write_bytes(b"tampered")
            with self.assertRaisesRegex(m.Stop, "snapshot digest"):
                read_test(public, self.owner)
            self.assertEqual(m.sha(snap.read("/assets/waypoint-map.png")[0]),
                             PINS["/assets/waypoint-map.png"])
            f.unlink()
            f.symlink_to(self.src / "assets" / f.name)
            with self.assertRaises((m.Stop, OSError)):
                read_test(public, self.owner)

    def test_snapshot_route_inventory(self):
        self.assertEqual(set(self.site.entries), set(PINS) | {static.RUNTIME_PATH})
        with self.assertRaises(TypeError):
            self.site.entries[static.RUNTIME_PATH] = None


if __name__ == "__main__":
    unittest.main(verbosity=2)
