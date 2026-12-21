"""Local acceptance tests using temporary OpenSSH keys and a synthetic root.

Run with Python 3.9+ and OpenSSH with ssh-keygen -Y support:
    python3 -B -m unittest discover -s docs/hosting/gis-runtime-artifact/review-channel -p test_register.py -v
"""

import base64
from concurrent.futures import ThreadPoolExecutor
import copy
import hashlib
import json
import os
from pathlib import Path
import stat
import subprocess
import tempfile
import unittest

import register


NAMESPACE = "tmar-gis-review-v1"
NOW = 1_800_000_000
RECEIPT = "642e72eab0f35e7b89014817e27d71f07362066e"
AUTO_PATH = "docs/orchestrator/evidence/gis-web-automatic/350.json"
REPORT_PATH = "docs/orchestrator/evidence/2026-12-21-gis-timing-350/REPORT.md"
SSH_KEYGEN = "/usr/bin/ssh-keygen"


def canonical(document):
    return (json.dumps(document, sort_keys=True, separators=(",", ":"), ensure_ascii=True) + "\n").encode("ascii")


def sha256(data):
    return hashlib.sha256(data).hexdigest()


def identity(build, commit, blob, label):
    return {
        "source_commit": commit * 40,
        "git_blob_oid": blob * 40,
        "sha256": sha256(label.encode("ascii")),
        "size_bytes": 11_600_000,
        "build": build,
        "block_id": "GIS-TRACK-EXAMPLE-A",
    }


@unittest.skipUnless(os.name == "posix", "POSIX ownership and link semantics required")
@unittest.skipUnless(Path(SSH_KEYGEN).is_file(), "system ssh-keygen is required for temporary test signatures")
class RegisterTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        key_home = tempfile.TemporaryDirectory(prefix="tmar-review-keys-")
        cls.addClassCleanup(key_home.cleanup)
        cls.keys = {}
        for station in ("windows", "mac", "untrusted"):
            key = Path(key_home.name) / station
            subprocess.run(
                [SSH_KEYGEN, "-q", "-t", "ed25519", "-N", "", "-C", "synthetic-" + station, "-f", str(key)],
                check=True,
                stdin=subprocess.DEVNULL,
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                timeout=15,
            )
            cls.keys[station] = key

    def setUp(self):
        # Model protected files even under an interactive group-writable umask.
        self.addCleanup(os.umask, os.umask(0o077))
        home = tempfile.TemporaryDirectory(prefix="tmar-review-root-")
        self.addCleanup(home.cleanup)
        self.root = Path(home.name).resolve(strict=True)
        self.uid = os.getuid()
        self.allowed = self.root / "opt/tmar-gis-review/allowed"
        self.reviews = self.root / "var/lib/tmar-gis-web-reviews"
        self.observations = self.root / "var/lib/tmar-gis-web-signer"
        for directory in (self.allowed.parent, self.reviews, self.observations):
            directory.mkdir(parents=True)
        self.allow_stations("windows", "mac")

        self.baseline = identity(349, "a", "b", "synthetic baseline")
        self.target = identity(350, "c", "d", "synthetic target")
        self.record_path = self.reviews / (self.target["sha256"] + ".json")
        self.observed_path = self.observations / ("observed-" + self.baseline["sha256"] + ".json")
        self.observed = {
            "version": 1,
            "main": "e" * 40,
            "baseline": copy.deepcopy(self.baseline),
            "decision": sha256(b"synthetic observation decision"),
            "secure": True,
            "observed": NOW - 200,
        }
        self.write_observed()

    def allow_stations(self, *stations):
        lines = []
        for station in stations:
            key_type, public_key, _ = self.keys[station].with_suffix(".pub").read_text(encoding="ascii").split(maxsplit=2)
            lines.append(f'gis-review-{station} namespaces="{NAMESPACE}" {key_type} {public_key}\n')
        self.allowed.write_bytes("".join(lines).encode("ascii"))
        self.allowed.chmod(0o644)

    def write_observed(self):
        self.observed_path.write_bytes(canonical(self.observed))
        self.observed_path.chmod(0o644)

    def proof(self, operation="register", station="windows"):
        intent = {
            "schema": "TMAR_GIS_WEB_INTENT_V1",
            "nonce": "1" * 32,
            "baseline": copy.deepcopy(self.baseline),
            "target": copy.deepcopy(self.target),
            "source": self.target["source_commit"],
            "evidence": "f" * 40,
            "receipt": RECEIPT,
            "requested_at": NOW - 30,
            "valid_until": NOW + 7200,
            "review": "GPT_SUBSTITUTE_PASS_SCOPED",
        }
        desktop = {
            "schema": "TMAR_GIS_DESKTOP_CHECK_V1",
            "live_sha256": sha256(canonical(self.observed)),
            "observed_main": self.observed["main"],
            "base": self.baseline["sha256"],
            "target": self.target["sha256"],
            "source": intent["source"],
            "desktop": "PASS",
            "review": intent["review"],
            "live_assets": 5,
            "routing": "PASS",
            "transfer": "PASS",
            "rollback": "PASS",
            "synthetic_only": True,
        }
        review = {
            "schema": "TMAR_GIS_INDEPENDENT_REVIEW_V1",
            "head": "2" * 40,
            "target": copy.deepcopy(self.target),
            "baseline": copy.deepcopy(self.baseline),
            "qa": "PASS_SCOPED",
            "review": intent["review"],
            "rollback": "PASS",
            "evidence": intent["evidence"],
            "nonce": intent["nonce"],
            "expires": intent["valid_until"],
            "files": {AUTO_PATH: sha256(canonical(desktop)), REPORT_PATH: sha256(b"synthetic independent report")},
        }
        return {
            "schema": "TMAR_GIS_REVIEW_PROOF_V1",
            "station": station,
            "repository": "mrhz1973/cursor-coordinate-converter",
            "ref": "refs/heads/main",
            "operation": operation,
            "issued_at": NOW,
            "review": review,
            "intent": intent,
            "desktop": desktop,
        }

    def envelope(self, proof, key=None, namespace=NAMESPACE):
        key = self.keys[key or proof["station"]]
        signed = subprocess.run(
            [SSH_KEYGEN, "-Y", "sign", "-f", str(key), "-n", namespace],
            input=canonical(proof),
            check=True,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            timeout=15,
        ).stdout
        self.assertTrue(signed.startswith(b"-----BEGIN SSH SIGNATURE-----\n"))
        return {"proof": proof, "signature": base64.b64encode(signed).decode("ascii")}

    def packet(self, proof=None, **options):
        return canonical(self.envelope(self.proof() if proof is None else proof, **options))

    def handle(self, packet, *, uid=None, signer_uid=None):
        return register.handle(
            packet, root=self.root, uid=self.uid if uid is None else uid,
            signer_uid=self.uid if signer_uid is None else signer_uid, now=NOW,
        )

    def assert_rejected(self, packet, **options):
        with self.assertRaises((ValueError, OSError)):
            self.handle(packet, **options)

    def assert_no_record(self):
        self.assertFalse(self.record_path.exists())
        self.assertFalse(self.record_path.is_symlink())

    def assert_result(self, actual, action, proof):
        pin = sha256(canonical(proof["review"]))
        self.assertEqual(actual, f"GIS_REVIEW_{action} {pin}\n".encode("ascii"))

    def test_check_for_each_authorized_station_does_not_register(self):
        self.allowed.chmod(0o444)
        self.observed_path.chmod(0o444)
        for station in ("windows", "mac"):
            with self.subTest(station=station):
                proof = self.proof("check", station)
                self.assert_result(self.handle(self.packet(proof)), "CHECKED", proof)
                self.assert_no_record()

    def test_register_is_exclusive_and_check_also_rejects_existing_target(self):
        proof = self.proof()
        packet = self.packet(proof)
        self.assert_result(self.handle(packet), "REGISTERED", proof)
        original = self.record_path.read_bytes()
        before = self.record_path.stat()
        self.assertEqual(original, canonical(proof["review"]))
        self.assertEqual(stat.S_IMODE(before.st_mode), 0o444)
        self.assertEqual(before.st_nlink, 1)

        self.assert_rejected(packet)
        self.assert_rejected(self.packet(self.proof(station="mac")))
        self.assert_rejected(self.packet(self.proof(operation="check")))
        after = self.record_path.stat()
        self.assertEqual(self.record_path.read_bytes(), original)
        self.assertEqual((after.st_dev, after.st_ino, after.st_mtime_ns, after.st_mode),
                         (before.st_dev, before.st_ino, before.st_mtime_ns, before.st_mode))

    def test_concurrent_registration_keeps_exactly_one_signed_review(self):
        proofs = [self.proof(station=station) for station in ("windows", "mac")]
        proofs[1]["review"]["head"] = "8" * 40
        packets = [self.packet(proof) for proof in proofs]

        def try_register(packet):
            try:
                return self.handle(packet)
            except (ValueError, OSError):
                return None

        with ThreadPoolExecutor(max_workers=2) as pool:
            results = list(pool.map(try_register, packets))
        winners = [(reply, proof) for reply, proof in zip(results, proofs) if reply is not None]
        self.assertEqual(len(winners), 1)
        (reply, proof), = winners
        self.assert_result(reply, "REGISTERED", proof)
        self.assertEqual(self.record_path.read_bytes(), canonical(proof["review"]))
        self.assertEqual(set(self.reviews.iterdir()), {self.record_path})

    def test_altered_envelope_and_proof_are_rejected(self):
        signed = self.envelope(self.proof("check"))
        noncanonical = json.dumps(signed, sort_keys=True, indent=2).encode("ascii") + b"\n"
        altered = copy.deepcopy(signed)
        altered["proof"]["operation"] = "register"
        duplicate_signature = canonical(signed).replace(b'"signature":', b'"signature":"duplicate","signature":', 1)
        for label, packet in (
            ("noncanonical", noncanonical),
            ("trailing data", canonical(signed) + b"{}\n"),
            ("extra envelope field", canonical({**signed, "extra": True})),
            ("duplicate key", duplicate_signature),
            ("altered operation", canonical(altered)),
            ("damaged signature encoding", canonical({**signed, "signature": signed["signature"] + "!"})),
            ("damaged signature bytes", canonical({**signed, "signature": base64.b64encode(b"bad").decode("ascii")})),
        ):
            with self.subTest(label=label):
                self.assert_rejected(packet)
                self.assert_no_record()

    def test_signature_must_match_station_and_namespace(self):
        proof = self.proof()
        for label, options in (
            ("untrusted key", {"key": "untrusted"}),
            ("trusted key for another station", {"key": "mac"}),
            ("wrong namespace", {"namespace": "tmar-synthetic-other"}),
        ):
            with self.subTest(label=label):
                self.assert_rejected(self.packet(proof, **options))
                self.assert_no_record()

    def test_removed_station_can_no_longer_register(self):
        candidate = self.packet(self.proof(station="windows"))
        windows_check = self.proof("check", "windows")
        self.assert_result(self.handle(self.packet(windows_check)), "CHECKED", windows_check)
        self.allow_stations("mac")
        self.assert_rejected(candidate)
        self.assert_no_record()
        mac_check = self.proof("check", "mac")
        self.assert_result(self.handle(self.packet(mac_check)), "CHECKED", mac_check)

    def test_proof_and_intent_time_constraints(self):
        self.observed["observed"] = NOW - 600
        self.write_observed()
        for label, requested, issued, deadline in (
            ("expired request", NOW - 300, NOW - 90, NOW),
            ("too little time before request expiration", NOW - 30, NOW, NOW + 1799),
            ("stale proof", NOW - 500, NOW - 301, NOW + 7200),
            ("future proof", NOW - 30, NOW + 1, NOW + 7200),
            ("proof predates request", NOW - 30, NOW - 31, NOW + 7200),
            ("request predates observation", NOW - 601, NOW, NOW + 7200),
            ("request lasts over one day", NOW - 30, NOW, NOW - 30 + 86401),
        ):
            with self.subTest(label=label):
                proof = self.proof()
                proof["issued_at"] = issued
                proof["intent"]["requested_at"] = requested
                proof["intent"]["valid_until"] = proof["review"]["expires"] = deadline
                self.assert_rejected(self.packet(proof))
                self.assert_no_record()

    def test_wrong_repository_ref_operation_or_mandate_is_rejected(self):
        for field, value in (
            ("schema", "TMAR_GIS_REVIEW_PROOF_V2"),
            ("repository", "fixture/another-repository"),
            ("ref", "refs/heads/review"),
            ("operation", "publish"),
        ):
            with self.subTest(field=field):
                proof = self.proof()
                proof[field] = value
                self.assert_rejected(self.packet(proof))
                self.assert_no_record()
        proof = self.proof()
        proof["intent"]["receipt"] = "3" * 40
        self.assert_rejected(self.packet(proof))
        self.assert_no_record()

    def test_target_build_must_advance_baseline(self):
        proof = self.proof()
        proof["intent"]["target"]["build"] = self.baseline["build"]
        proof["review"]["target"]["build"] = self.baseline["build"]
        proof["review"]["files"][AUTO_PATH.replace("350.json", "349.json")] = proof["review"]["files"].pop(AUTO_PATH)
        self.assert_rejected(self.packet(proof))
        self.assert_no_record()

    def test_signed_review_must_agree_with_intent_and_evidence(self):
        for field, value in (
            ("nonce", "4" * 32),
            ("evidence", "5" * 40),
            ("expires", NOW + 7201),
            ("qa", "FAIL"),
            ("rollback", "FAIL"),
        ):
            with self.subTest(field=field):
                proof = self.proof()
                proof["review"][field] = value
                self.assert_rejected(self.packet(proof))
                self.assert_no_record()
        proof = self.proof()
        proof["review"]["target"]["git_blob_oid"] = "6" * 40
        self.assert_rejected(self.packet(proof))
        self.assert_no_record()

    def test_evidence_digest_must_cover_the_desktop_report(self):
        proof = self.proof()
        proof["review"]["files"][AUTO_PATH] = sha256(b"synthetic but different desktop report")
        self.assert_rejected(self.packet(proof))
        self.assert_no_record()

    def test_consistent_digest_does_not_replace_checks_on_desktop_evidence(self):
        for field, value in (
            ("routing", "FAIL"),
            ("transfer", "FAIL"),
            ("rollback", "FAIL"),
            ("synthetic_only", False),
            ("target", sha256(b"another target")),
            ("live_sha256", sha256(b"another observed file")),
            ("observed_main", "7" * 40),
        ):
            with self.subTest(field=field):
                proof = self.proof()
                proof["desktop"][field] = value
                proof["review"]["files"][AUTO_PATH] = sha256(canonical(proof["desktop"]))
                self.assert_rejected(self.packet(proof))
                self.assert_no_record()

    def test_a_signed_digest_for_an_insecure_observation_is_rejected(self):
        self.observed["secure"] = False
        self.write_observed()
        self.assert_rejected(self.packet())
        self.assert_no_record()

    def test_symlinks_in_input_paths_are_rejected(self):
        packet = self.packet()
        for path in (self.allowed, self.observed_path, self.observations):
            with self.subTest(path=path.name):
                real_path = path.with_name(path.name + ".real")
                path.rename(real_path)
                path.symlink_to(real_path.name, target_is_directory=real_path.is_dir())
                try:
                    self.assert_rejected(packet)
                    self.assert_no_record()
                finally:
                    path.unlink()
                    real_path.rename(path)

    def test_hardlinked_inputs_are_rejected(self):
        packet = self.packet()
        for path in (self.allowed, self.observed_path):
            with self.subTest(path=path.name):
                alias = path.with_name(path.name + ".alias")
                os.link(path, alias)
                try:
                    self.assert_rejected(packet)
                    self.assert_no_record()
                finally:
                    alias.unlink()

    def test_existing_symlink_target_is_never_followed_or_replaced(self):
        protected = self.root / "unrelated-synthetic-file"
        protected.write_bytes(b"keep these bytes\n")
        self.record_path.symlink_to(protected)
        self.assert_rejected(self.packet())
        self.assertTrue(self.record_path.is_symlink())
        self.assertEqual(protected.read_bytes(), b"keep these bytes\n")

    def test_symlink_in_record_directory_cannot_redirect_output(self):
        destination = self.reviews.with_name("synthetic-alternate-directory")
        self.reviews.rename(destination)
        self.reviews.symlink_to(destination.name, target_is_directory=True)
        self.assert_rejected(self.packet())
        self.assertFalse((destination / self.record_path.name).exists())

    def test_writable_permissions_and_wrong_owners_are_rejected(self):
        packet = self.packet()
        for path, unsafe_mode in ((self.allowed, 0o664), (self.observed_path, 0o666), (self.reviews, 0o777)):
            with self.subTest(path=path.name):
                mode = stat.S_IMODE(path.stat().st_mode)
                path.chmod(unsafe_mode)
                try:
                    self.assert_rejected(packet)
                    self.assert_no_record()
                finally:
                    path.chmod(mode)
        self.assert_rejected(packet, uid=self.uid + 1)
        self.assert_rejected(packet, signer_uid=self.uid + 1)
        self.assert_no_record()


if __name__ == "__main__":
    unittest.main()
