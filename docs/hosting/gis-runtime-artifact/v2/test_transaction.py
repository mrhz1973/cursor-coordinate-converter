"""Run the candidate publisher against real loopback HTTP and TLS checks.

No system trust changes. The record authorizing this fixture is synthetic.
There is no SSH, service control or production endpoint in this test.
"""
from contextlib import ExitStack
from dataclasses import asdict
import io
import json
import os
from pathlib import Path
import ssl
import tempfile
import unittest
from urllib.request import build_opener, ProxyHandler, HTTPSHandler

from origin import LabServer, model, static, test_snapshot as read_test
from test_origin import contexts, running
import artifact_publisher as pub
from endpoint_readiness import EndpointReadiness, NoRedirect
from fixture_approval import FixtureApprovalReader
from prepare_v2_local import sources, write_new
from release_intake import encode_request, submit
from test_v2_local import site


def reader(context):
    client = EndpointReadiness(timeout=12)
    client.opener = build_opener(ProxyHandler({}), NoRedirect(), HTTPSHandler(context=context))
    return client


class TlsTransaction(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        (cls.old, cls.new, cls.dev, cls.assets, cls.authority, cls.head, cls.packet) = sources()
        print("source", cls.head, "approval=fixture", flush=True)

    def qualify(self, break_trust):
        with ExitStack() as stack:
            root, port = stack.enter_context(site(self.old, self.assets))
            with tempfile.TemporaryDirectory() as tmp:
                ca, tls = contexts(Path(tmp))
                dev_ca, dev_tls = contexts(Path(tmp))
            self.assertTrue(ca.check_hostname and dev_ca.check_hostname)
            self.assertEqual(ca.verify_mode, ssl.CERT_REQUIRED)
            public = static.StaticFiles(root / "public", os.geteuid())
            stack.callback(public.close)
            trial = read_test(Path(os.environ["GIS_V2_LOCAL_PACK"]) / "test-340", os.geteuid())
            live = stack.enter_context(running(LabServer(public, tls)))
            test = stack.enter_context(running(LabServer(trial, dev_tls)))
            http = f"http://127.0.0.1:{port}" + static.RUNTIME_PATH
            https = "https://" + live.authority + "/gis"
            dev = "https://" + test.authority + "/gis"
            self.assertNotEqual(live.authority, test.authority)
            normal, isolated = reader(ca), reader(dev_ca)
            log = []

            def ready(snap):
                i = snap.identity
                h = normal._get(http, i)
                # Inject the other site's trust store for one step only.
                # This must cause an actual certificate verification failure.
                invalid = break_trust and i == self.new.identity
                s = (isolated if invalid else normal)._get(https, i)
                t = isolated._get(dev, self.dev.identity)
                self.assertEqual((t.verified_url, t.status, t.sha256, t.size_bytes),
                                 (True, 200, self.dev.identity.sha256, self.dev.identity.size_bytes))
                self.assertEqual((h.verified_url, h.status, h.sha256), (True, 200, i.sha256))
                if invalid:
                    self.assertEqual((s.verified_url, s.status, s.size_bytes), (False, 0, 0))
                else:
                    self.assertEqual((s.verified_url, s.status, s.sha256), (True, 200, i.sha256))
                log.append([i.build, h.status, s.status, t.status])
                local_pair = h.verified_url and s.verified_url
                return model.EndpointProof(h.status, s.status, h.sha256, s.sha256,
                                           h.size_bytes, s.size_bytes, local_pair,
                                           local_pair and h.status == s.status == 200)

            private = root / "private"
            ev = pub.encoded({"TEST_ONLY": True, "source": self.head})
            record = model.Approval(self.new.identity, self.old.identity, "PASS_SCOPED",
                                    "GPT_SUBSTITUTE_PASS_SCOPED", "tls-fixture-only",
                                    model.sha(ev), True)
            write_new(private / pub.EVIDENCE, ev, 0o600)
            write_new(private / pub.APPROVAL, pub.encoded(asdict(record)), 0o600)
            publisher = pub.Publisher(root, self.authority, ready, FixtureApprovalReader(private))
            result = submit(publisher, io.BytesIO(encode_request(self.packet, self.new.content)))
            expected = self.old if break_trust else self.new
            self.assertEqual(result, "ROLLED_BACK_VERIFIED" if break_trust else
                             "TECHNICAL_RELEASE_VERIFIED")
            self.assertEqual([x[0] for x in log], [337,339,337] if break_trust else [337,339])
            self.assertEqual((root / "public" / model.RUNTIME).read_bytes(), expected.content)
            backup = private / ("backup-" + self.old.identity.sha256 + ".html")
            self.assertEqual(backup.read_bytes(), self.old.content)
            self.assertEqual(backup.stat().st_mode & 0o777, 0o600)
            self.assertEqual(json.loads((private / pub.STATE).read_bytes()),
                             asdict(expected.identity))
            self.assertFalse((private / pub.JOURNAL).exists())
            print(json.dumps({"lab": result, "build_http_https_test": log}, sort_keys=True),
                  flush=True)

    def test_real_tls_roundtrip(self):
        self.qualify(False)

    def test_crossed_trust_restores_baseline(self):
        self.qualify(True)


if __name__ == "__main__":
    unittest.main(verbosity=2)
