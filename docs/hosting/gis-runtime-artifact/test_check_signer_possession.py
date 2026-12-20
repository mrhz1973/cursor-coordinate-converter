"""Only disposable local fixture identities. Never touches enrolled keys or the VPS."""
import json
from pathlib import Path
import subprocess
import tempfile
import unittest
from unittest.mock import patch

import check_signer_possession as check


class PublicProof(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.folder = tempfile.TemporaryDirectory(prefix="gis-fixtures-")
        cls.addClassCleanup(cls.folder.cleanup)
        cls.work = Path(cls.folder.name)
        cls.keys = {}
        for role in ("original", "prospect", "unrelated"):
            path = cls.work / role
            subprocess.run(["/usr/bin/ssh-keygen", "-q", "-t", "ed25519",
                            "-N", "", "-C", "unit-fixture", "-f", str(path)],
                           check=True, stdin=subprocess.DEVNULL, timeout=10)
            fields = path.with_suffix(".pub").read_bytes().split()
            cls.keys[role] = b"tmar-gis-release-authority " + b" ".join(fields[:2]) + b"\n"
        cls.pin = subprocess.check_output(
            ["/usr/bin/ssh-keygen", "-lf", str(cls.work / "prospect.pub")],
            text=True, timeout=10).split()[1]

    def session(self, **kw):
        default = dict(current_public=self.keys["original"], proposed_public=self.keys["prospect"],
                       expected_fingerprint=self.pin, configuration="1"*64,
                       receipt="2"*64, signing_policy="3"*64, head="4"*40)
        default.update(kw)
        return check.ProofSession(**default)

    def proof(self, data, role="prospect", namespace=check.NAMESPACE):
        self.assertIn(b'"purpose":"possession-only"', data)
        return subprocess.check_output(
            ["/usr/bin/ssh-keygen", "-Y", "sign", "-q", "-n", namespace,
             "-f", str(self.work / role)], input=data, timeout=10)

    def test_real_openssh_proof_once(self):
        session = self.session()
        msg = json.loads(session.challenge)
        self.assertEqual(msg["scope"], "GIS-web")
        self.assertNotIn("allowed", msg)
        sig = self.proof(session.challenge)
        self.assertEqual(session.verify(sig), "POSSESSION_ONLY_NOT_ENROLLED")
        with self.assertRaises(ValueError):
            session.verify(sig)

    def test_no_reuse_across_sessions(self):
        first, second = self.session(), self.session()
        self.assertNotEqual(first.challenge, second.challenge)
        with self.assertRaises(ValueError):
            second.verify(self.proof(first.challenge))

    def test_wrong_service_context_or_bytes(self):
        for kind in ("role", "context", "tamper"):
            with self.subTest(kind=kind):
                session = self.session()
                sig = self.proof(session.challenge + (b" " if kind == "tamper" else b""),
                                 role="unrelated" if kind == "role" else "prospect",
                                 namespace="unit-other" if kind == "context" else check.NAMESPACE)
                with self.assertRaises(ValueError):
                    session.verify(sig)

    def test_unknown_or_shared_key(self):
        for override in (dict(current_public=self.keys["prospect"]),
                         dict(expected_fingerprint=""), dict(proposed_public=self.keys["unrelated"]),
                         dict(proposed_public=self.keys["prospect"]*2),
                         dict(proposed_public=b"invalid"), dict(receipt=""), dict(head="HEAD"),
                         dict(signing_policy="0"), dict(configuration="unqualified")):
            with self.subTest(field=next(iter(override))), self.assertRaises(ValueError):
                self.session(**override)

    def test_bounded_and_fail_closed(self):
        for raw in (None, b"", b"x"*4097, b"wrong"):
            session = self.session()
            with self.assertRaises(ValueError):
                session.verify(raw)
            with self.assertRaises(ValueError):
                session.verify(self.proof(session.challenge))

    def test_expiry_and_backwards_time(self):
        for offset in (-1, check.TTL):
            session = self.session()
            sig = self.proof(session.challenge)
            issued = json.loads(session.challenge)["issued_at"]
            with patch.object(check.time, "time", return_value=issued + offset), self.assertRaises(ValueError):
                session.verify(sig)

    def test_expiry_while_checking(self):
        session = self.session()
        sig = self.proof(session.challenge)
        with patch.object(check.time, "monotonic",
                          side_effect=[session._start, session._start + check.TTL]), self.assertRaises(ValueError):
            session.verify(sig)


if __name__ == "__main__":
    unittest.main()
