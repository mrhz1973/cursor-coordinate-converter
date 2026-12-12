"""Dual-site rehearsal only. No operational URLs, credentials or installation.

Requires a synchronized canonical main + the pinned development object.
HTTP and Git are real. TLS status, approval and service state are fixtures.
No production entrypoint imports this test.
"""
from contextlib import contextmanager
from dataclasses import asdict
import http.client
import io
import json
import os
from pathlib import Path
import tempfile
import threading
import unittest

import artifact_publisher as publisher
from fixture_approval import FixtureApprovalReader
import publication_model as model
import release_intake as intake
import static_runtime as static
from static_service import BoundedStaticServer

from prepare_v2_local import DEV, populate, sources, verify, write_new


@contextmanager
def site(runtime, assets):
    """An independent, disposable tree, private journal and loopback origin."""
    model.require(os.geteuid() != 0, "no root")
    with tempfile.TemporaryDirectory(prefix="gis-v2-local-") as tmp:
        root = Path(tmp)
        private, public = root / "private", root / "public"
        private.mkdir(mode=0o700)
        populate(public, runtime, assets)
        write_new(private / publisher.STATE, publisher.encoded(asdict(runtime.identity)), 0o600)
        verify(public, runtime, assets)
        files = static.StaticFiles(public, os.geteuid())
        try:
            with BoundedStaticServer(("127.0.0.1", 0), files) as server:
                thread = threading.Thread(target=server.serve_forever,
                                          kwargs={"poll_interval": 0.02}, daemon=True)
                thread.start()
                try:
                    yield root, server.server_port
                finally:
                    server.shutdown()
                    thread.join()
        finally:
            files.close()


def fetch(port, route=static.RUNTIME_PATH, method="GET"):
    c = http.client.HTTPConnection("127.0.0.1", port, timeout=12)
    try:
        c.request(method, route)
        r = c.getresponse()
        return r.status, r.read()
    finally:
        c.close()


class V2Local(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        (cls.old, cls.new, cls.dev, cls.assets, cls.authority, cls.main, cls.packet) = sources()
        print("actual source", cls.main, "loopback only, synthetic TLS and approvals", flush=True)

    def check_site(self, port, expected):
        status, body = fetch(port, static.RUNTIME_PATH + "?v=" + expected.identity.sha256[:12])
        self.assertEqual((status, len(body), model.sha(body)),
                         (200, len(expected.content), expected.identity.sha256))
        for route, content in self.assets.items():
            self.assertEqual(fetch(port, route), (200, content))
        for path in ("/", "/.git/config", "/docs/FRONTIER.md", "/private/current.json",
                     "/assets/../private/approved.json", "/%2e%2e/private/evidence.json"):
            self.assertEqual(fetch(port, path)[0], 404)
        self.assertEqual(fetch(port, method="POST")[0], 405)

    def test_extra_file_rejected(self):
        with tempfile.TemporaryDirectory() as tmp:
            target = Path(tmp) / "site"
            populate(target, self.new, self.assets)
            write_new(target / "unexpected.txt", b"fixture", 0o600)
            with self.assertRaisesRegex(model.Stop, "inventory"):
                verify(target, self.new, self.assets)

    def test_isolation(self):
        with site(self.old, self.assets) as (a, port), site(self.dev, self.assets) as (b, test):
            self.assertNotEqual(port, test)
            self.assertFalse((a / "public" / model.RUNTIME).samefile(b / "public" / model.RUNTIME))
            self.check_site(port, self.old)
            self.check_site(test, self.dev)
            # Remove a TEST file inside this disposable fixture only.
            (b / "public" / model.RUNTIME).unlink()
            self.assertEqual(fetch(test)[0], 404)
            self.check_site(port, self.old)

    def exercise(self, fault):
        with site(self.old, self.assets) as (root, port), site(self.dev, self.assets) as (_, test):
            private = root / "private"
            observed = []

            def readiness(target):
                status, body = fetch(port)
                digest = model.sha(body)
                observed.append(digest)
                self.assertEqual(digest, target.identity.sha256)
                self.assertEqual(model.sha(fetch(test)[1]), DEV.sha256)
                # Fault injection models a failed HTTPS check; no actual TLS.
                tls = 503 if fault == "tls" and target == self.new else status
                return model.EndpointProof(status, tls, digest, digest, len(body), len(body),
                                           True, True)

            evidence = publisher.encoded({"fixture_only": True, "source": self.main})
            record = model.Approval(self.new.identity, self.old.identity, "PASS_SCOPED",
                                    "GPT_SUBSTITUTE_PASS_SCOPED", "local-rehearsal-only",
                                    model.sha(evidence), fault != "denied")
            write_new(private / publisher.EVIDENCE, evidence, 0o600)
            write_new(private / publisher.APPROVAL, publisher.encoded(asdict(record)), 0o600)
            pub = publisher.Publisher(root, self.authority, readiness, FixtureApprovalReader(private))
            frame = intake.encode_request(self.packet, self.new.content)
            if fault == "tamper":
                frame = frame[:-1] + bytes([frame[-1] ^ 1])
            backup = private / ("backup-" + self.old.identity.sha256 + ".html")
            if fault in ("denied", "tamper"):
                with self.assertRaises(model.Stop):
                    intake.submit(pub, io.BytesIO(frame))
                self.assertFalse(backup.exists())
                self.assertNotIn(self.new.identity.sha256, observed)
            else:
                result = intake.submit(pub, io.BytesIO(frame))
                self.assertEqual(result, "ROLLED_BACK_VERIFIED" if fault else
                                 "TECHNICAL_RELEASE_VERIFIED")
                self.assertIn(self.new.identity.sha256, observed)
                self.assertEqual(backup.read_bytes(), self.old.content)
                self.assertEqual(backup.stat().st_mode & 0o777, 0o600)
                self.assertEqual(fetch(port, "/" + backup.name)[0], 404)
            expected = self.old if fault else self.new
            self.check_site(port, expected)
            self.check_site(test, self.dev)
            self.assertEqual(json.loads((private / publisher.STATE).read_bytes()),
                             asdict(expected.identity))
            self.assertFalse((private / publisher.JOURNAL).exists())

    def test_switch(self):
        self.exercise(None)

    def test_failed_readiness_restores_337(self):
        self.exercise("tls")

    def test_refused_approval(self):
        self.exercise("denied")

    def test_damaged_frame(self):
        self.exercise("tamper")


if __name__ == "__main__":
    unittest.main(verbosity=2)
