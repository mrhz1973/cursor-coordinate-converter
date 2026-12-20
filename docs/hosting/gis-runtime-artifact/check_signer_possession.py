"""Verify possession of a prospective GIS service public key. Inspection only.

No release decision, trust change, access to credentials, network or service.
The expected fingerprint comes from the authenticated custodian, independently
of the proposal. Possession is not verification of the custodian or of policy.
"""
import base64
import hashlib
import json
from pathlib import Path
import re
import secrets
import subprocess
import tempfile
import threading
import time

# The existing verifier accepts exactly this Ed25519 public key representation.
PRINCIPAL = "tmar-gis-release-authority"
NAMESPACE = "tmar-gis-web-enrollment-v1"
CONTEXT = "mrhz1973/cursor-coordinate-converter"
TTL = 300


def _check(ok):
    if not ok:
        raise ValueError("GIS service identity proof rejected")


def fingerprint(public):
    _check(type(public) is bytes and 0 < len(public) <= 256)
    match = re.fullmatch(rb"tmar-gis-release-authority ssh-ed25519 ([A-Za-z0-9+/]{68})\n", public)
    _check(match)
    wire = base64.b64decode(match[1], validate=True)
    _check(len(wire) == 51 and wire[:19] == b"\x00\x00\x00\x0bssh-ed25519\x00\x00\x00\x20")
    return "SHA256:" + base64.b64encode(hashlib.sha256(wire).digest()).decode("ascii").rstrip("=")


class ProofSession:
    """One local verifier process, one outstanding challenge, one attempt."""

    def __init__(self, *, current_public, proposed_public, expected_fingerprint,
                 configuration, receipt, signing_policy, head):
        current = fingerprint(current_public)
        new = fingerprint(proposed_public)
        _check(new != current and new == expected_fingerprint)
        _check(all(type(v) is str and re.fullmatch("[0-9a-f]{64}", v)
                   for v in (configuration, receipt, signing_policy)))
        _check(type(head) is str and re.fullmatch("[0-9a-f]{40}", head))
        self._public = proposed_public
        self._lock = threading.Lock()
        self._used = False
        self._start = time.monotonic()
        self._issued = int(time.time())
        self._request = (json.dumps({
            "schema": "TMAR_GIS_WEB_KEY_POSSESSION_V1", "repository": CONTEXT,
            "purpose": "possession-only", "scope": "GIS-web", "ref": "refs/heads/main",
            "nonce": secrets.token_hex(32), "issued_at": self._issued,
            "expires_at": self._issued + TTL, "head": head, "active_fingerprint": current,
            "proposed_fingerprint": new, "configuration_sha256": configuration,
            "migration_receipt_sha256": receipt, "signing_policy_sha256": signing_policy,
        }, sort_keys=True, separators=(",", ":")) + "\n").encode("ascii")

    @property
    def challenge(self):
        return self._request

    def _fresh(self):
        _check(0 <= time.monotonic() - self._start < TTL
               and self._issued <= time.time() < self._issued + TTL)

    def verify(self, signature):
        with self._lock:
            _check(not self._used)
            self._used = True
        self._fresh()
        _check(type(signature) is bytes and 0 < len(signature) <= 4096)
        with tempfile.TemporaryDirectory(prefix="gis-public-proof-") as tmp:
            allowed = Path(tmp) / "allowed"
            proof = Path(tmp) / "proof"
            allowed.write_bytes(self._public)
            proof.write_bytes(signature)
            result = subprocess.run(
                ["/usr/bin/ssh-keygen", "-Y", "verify", "-I", PRINCIPAL,
                 "-n", NAMESPACE, "-f", str(allowed), "-s", str(proof)],
                input=self.challenge, timeout=10, stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL, env={"PATH": "/usr/bin:/bin", "LC_ALL": "C"})
        _check(result.returncode == 0)
        self._fresh()
        return "POSSESSION_ONLY_NOT_ENROLLED"
