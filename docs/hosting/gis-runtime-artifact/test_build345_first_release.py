"""First release after migration, using a synchronized, clean canonical main.

The local fixture has no valid signing material or migration record. Mock only
these inputs for the positive path and supply an in-memory baseline proof.
No server, approval files, changes to Git refs or production keys.
"""
from dataclasses import asdict, replace
import json
import os
from pathlib import Path
import unittest
from unittest.mock import patch

import approval_issuer as records
import artifact_publisher as p
import prepare_artifact as prep
from prepare_v2_local import DEV
import publication_model as m
import release_authority as authority
import verify_build339_evidence as history
import verify_build341_evidence as offline
import verify_build342_evidence as writerpin
import verify_build343_evidence as gpspin
import verify_build344_evidence as prior
import verify_build345_evidence as first


class FirstRelease345(unittest.TestCase):
    def test_exact_first_release_and_boundaries(self):
        repo = Path(os.environ["TMAR_FIXTURE_SOURCE"]).resolve(strict=True)
        head = os.environ["TMAR_FIXTURE_MAIN"]
        self.assertNotEqual(os.geteuid(), 0)
        self.assertIs(authority.first, first)
        self.assertEqual(prep.line(repo, "status", "--porcelain"), "")
        self.assertEqual(prep.line(repo, "rev-parse", "HEAD"), head)
        self.assertEqual(len(first.REQUIRED_SIGNED_FILES), 86)
        self.assertEqual(len(first.PINNED), 28)
        self.assertEqual(authority.MAX_EVIDENCE_FILES, 32)
        self.assertEqual(len(first.REQUIRED_SIGNED_FILES), len(prior.REQUIRED_SIGNED_FILES) + len(first.PINNED))
        self.assertTrue(prior.REQUIRED_SIGNED_FILES.items() <= first.REQUIRED_SIGNED_FILES.items())
        for path in (authority.DECISION, authority.SIGNATURE, records.GATE_PATH):
            self.assertIsNone(authority.blob(repo, head, path, p.MAX_JSON, optional=True))
        decision = {
            "schema": "TMAR_GIS_RELEASE_DECISION_V2", "decision_id": "1" * 32,
            "issued_at": 1700000000, "expires_at": 1700003600,
            "candidate": asdict(first.FIRST), "baseline": asdict(first.BASELINE),
            "evidence_commit": first.EVIDENCE_COMMIT,
            "evidence_files": dict(first.REQUIRED_SIGNED_FILES),
            "candidate_qa": "PASS_SCOPED", "review": "GPT_SUBSTITUTE_PASS_SCOPED",
            "migration_receipt_commit": head, "migration_receipt_sha256": "d" * 64,
            "configuration_sha256": "e" * 64, "operator_authorized": True, "allowed": True,
        }
        self.assertLessEqual(len(p.encoded(decision)), p.MAX_JSON)

        expected_baseline = first.BASELINE

        def proof(snap):
            self.assertEqual(snap.identity, expected_baseline)
            i = snap.identity
            return m.EndpointProof(200, 200, i.sha256, i.sha256,
                                   i.size_bytes, i.size_bytes, True, True)

        def authorize(d, ref=head):
            return authority.authorize_decision(repo, ref, p.encoded(d), b"fixture", b"fixture",
                                                "e" * 64, proof, now=1700000001)

        with self.assertRaisesRegex(m.Stop, "fixed independent Ed25519 trust anchor"):
            authorize(decision)
        with patch.object(authority, "verify_signature"):
            with self.assertRaisesRegex(m.Stop, "missing or nonregular evidence entry"):
                authorize(decision)
            with self.assertRaisesRegex(m.Stop, "source cache stale"):
                authorize(decision, ref="0" * 40)
            with self.assertRaisesRegex(m.Stop, "decision not currently valid"):
                authorize(dict(decision, expires_at=1700000001))
            with self.assertRaisesRegex(m.Stop, "decision gate"):
                authorize(dict(decision, operator_authorized=False))
            for historical in (records.CANDIDATE, history.FIRST, DEV, offline.FIRST, writerpin.FIRST, gpspin.FIRST, prior.FIRST):
                with self.assertRaisesRegex(m.Stop, "exact Build345"):
                    authorize(dict(decision, candidate=asdict(historical)))
                with self.assertRaisesRegex(m.Stop, "cannot be a release baseline"):
                    authorize(dict(decision, baseline=asdict(historical)))
            for attr, value in (("source_commit", first.MERGE), ("git_blob_oid", prior.BLOB),
                                ("sha256", prior.SHA), ("size_bytes", first.SIZE + 1),
                                ("block_id", prior.FIRST.block_id), ("build", 346)):
                with self.assertRaisesRegex(m.Stop, "exact Build345"):
                    authorize(dict(decision, candidate=dict(decision["candidate"], **{attr: value})))
            with self.assertRaisesRegex(m.Stop, "exact Build345"):
                authorize(dict(decision, baseline=asdict(replace(first.BASELINE, source_commit=head))))
            with self.assertRaisesRegex(m.Stop, "evidence pins"):
                authorize(dict(decision, evidence_commit=prior.EVIDENCE_COMMIT))
            with self.assertRaisesRegex(m.Stop, "evidence pins"):
                authorize(dict(decision, evidence_files=dict(prior.REQUIRED_SIGNED_FILES)))
            with self.assertRaisesRegex(m.Stop, "evidence pins"):
                authorize(dict(decision, evidence_files={**decision["evidence_files"],
                                                         "docs/orchestrator/evidence/extra": "d" * 64}))
            for path in first.REQUIRED_SIGNED_FILES:
                pins = dict(first.REQUIRED_SIGNED_FILES)
                del pins[path]
                with self.assertRaisesRegex(m.Stop, "evidence pins"):
                    authorize(dict(decision, evidence_files=pins))
                pins[path] = "0" * 64
                with self.assertRaisesRegex(m.Stop, "evidence pins"):
                    authorize(dict(decision, evidence_files=pins))
            with patch.object(authority, "migration_gate", return_value={"fixture_only": True}):
                approval, evidence = authorize(decision)
                expected_baseline = first.EMERGENCY
                rescue_decision = dict(decision, decision_id="2"*32, baseline=asdict(first.EMERGENCY))
                rearmed, proof_bytes = authorize(rescue_decision)
                self.assertEqual(rearmed.baseline, first.EMERGENCY)
                self.assertEqual(rearmed.identity, first.FIRST)
                self.assertEqual(p.decoded(proof_bytes)["baseline_readiness"]["http_sha256"],
                                 first.EMERGENCY.sha256)
                self.assertNotEqual(approval.evidence_sha256, rearmed.evidence_sha256)
                with self.assertRaisesRegex(m.Stop, "exact Build345"):
                    authorize(dict(decision, baseline=asdict(replace(first.EMERGENCY, sha256=first.BASELINE.sha256))))
                with self.assertRaisesRegex(m.Stop, "release progression"):
                    authorize(dict(decision, candidate=asdict(first.EMERGENCY)))
        self.assertEqual((approval.identity, approval.baseline), (first.FIRST, first.BASELINE))
        self.assertEqual(p.read_approval_records(p.encoded(asdict(approval)), evidence), approval)
        with self.assertRaisesRegex(m.Stop, "evidence bytes mismatch"):
            p.read_approval_records(p.encoded(asdict(approval)), evidence + b" ")
        with self.assertRaisesRegex(m.Stop, "HEAD no longer current"):
            authority.BoundApprovalReader(lambda: approval, lambda: "0" * 40, lambda: 1700000001)()
        receipt = p.decoded(evidence)["first_release_observation"]
        self.assertEqual(receipt["observed_main"], head)
        self.assertEqual(receipt["fallback_337_policy_mismatch"], "FINDING")
        self.assertEqual(receipt["hidden_web_gps"], "paused")
        self.assertTrue(receipt["cumulative_reverse_exact"])
        self.assertFalse(receipt["release_authorized"])
        self.assertEqual(receipt["legacy_tab_overwrite"], "FINDING")
        self.assertIs(receipt["physical_device_qa"], False)
        self.assertEqual(receipt["edge_gps_per_platform"], 16)
        self.assertEqual(receipt["webkit_reload_offscreen"], 9)
        self.assertTrue(receipt["local_recovery_verified"])
        self.assertEqual(receipt["external_review"], "PENDING_POST_HOC")
        self.assertEqual(receipt["edge_restore_per_platform"], 17)
        self.assertEqual(receipt["edge_consent_per_platform"], 11)
        self.assertEqual(receipt["rollback_gps_erasure"], "PASS_SCOPED")
        self.assertEqual(receipt["rollback_data_round_trip"], "PASS_SCOPED")
        self.assertTrue(receipt["slow_loopback_exact"])
        self.assertEqual(receipt["emergency"], asdict(first.EMERGENCY))
        self.assertEqual(receipt["offline_recovery"], "PASS_SCOPED")
        self.assertEqual(receipt["simulated_phone_tablet"], 4)
        self.assertEqual(receipt["compact_per_platform"], 8)
        self.assertEqual(receipt["webkit_emergency"], 12)
        rollback = receipt["historical_344"]
        self.assertEqual(rollback["candidate"], asdict(prior.FIRST))
        self.assertFalse(rollback["release_authorized"])
        self.assertTrue(rollback["cumulative_reverse_exact"])
        gps = rollback["historical_343"]
        self.assertEqual(gps["candidate"], asdict(gpspin.FIRST))
        self.assertTrue(gps["cumulative_reverse_exact"])
        self.assertFalse(gps["release_authorized"])
        self.assertEqual(gps["webkit_reload_offscreen"], 5)
        writer = gps["historical_342"]
        self.assertEqual(writer["candidate"], asdict(writerpin.FIRST))
        self.assertEqual(writer["edge_consent_per_platform"], 11)
        self.assertEqual(writer["visible_webkit"], 9)
        self.assertTrue(writer["cumulative_reverse_exact"])
        self.assertFalse(writer["release_authorized"])
        previous = writer["historical_341"]
        self.assertEqual(previous["candidate"], asdict(offline.FIRST))
        self.assertTrue(previous["cumulative_reverse_exact"])
        self.assertFalse(previous["release_authorized"])
        past = previous["historical_339"]
        self.assertTrue(past["cumulative_reverse_exact"])
        self.assertEqual(past["delta_browser_cases_verified"], 15)
        self.assertEqual(past["historical_338"]["hud_cases_verified"], 26)
        self.assertEqual(past["historical_338"]["finalization_cases_verified"], 8)
        self.assertEqual(past["historical_338"]["zoom_suite_receipts_verified"], 4)
        # Signed metadata and the raw pinned receipts are separate checks.
        original = {name: prep.git(repo, "show", first.EVIDENCE_COMMIT + ":" + name)
                    for name in first.PINNED}
        for path in original:
            with self.assertRaisesRegex(m.Stop, "receipt set or digest"):
                first.check_receipts({**original, path: original[path] + b" "})
        restore = p.decoded(original[first.GPS + "restore-win.json"])
        for changes in ({"status": "PASS_SCOPED"}, {"forgotOnRollbackWithoutReset": False},
                        {"anchorAt337Boot": True}, {"anchorAfter337HistoryClear": True},
                        {"anchorAfter337FullReset": True}, {"dataRoundTrip": "FINDING"},
                        {"holds": []}, {"releaseAuthorized": True}):
            with self.assertRaisesRegex(m.Stop, "rollback erasure"):
                first.check_restore({**restore, **changes}, "win32")
        emergency = p.decoded(original[first.GPS + "emergency-win.json"])
        for change in ({"emergencySha256": first.BASELINE.sha256}, {"experimental": True},
                       {"atBoot": {**emergency["online"]["atBoot"], "online": True}}):
            with self.assertRaisesRegex(m.Stop, "337E offline recovery"):
                first.check_emergency({**emergency, "online": {**emergency["online"], **change}}, "win32")
        phone = p.decoded(original[first.GPS + "iphone-recovery.json"])
        with self.assertRaisesRegex(m.Stop, "recovery control unavailable"):
            first.check_simulator(dict(phone, unreachable=["gpsRecover"]), "iphone", "recovery")
        current = prep.git(repo, "cat-file", "blob", first.BLOB)
        with self.assertRaisesRegex(m.Stop, "payload identity"):
            first.verify_delta(prep.git(repo, "cat-file", "blob", prior.BLOB), current[:-1] + b"!")
        self.assertEqual(prep.line(repo, "status", "--porcelain"), "")
        print(json.dumps({
            "status": "PASS_SCOPED", "main": head, "first": asdict(first.FIRST), "baseline": 337,
            "evidence_commit": first.EVIDENCE_COMMIT, "required_signed_files": len(first.REQUIRED_SIGNED_FILES),
            "rollback_semantic_denials": 8, "emergency_semantic_denials": 3,
            "unreachable_recovery_refused": True, "rescue_baseline_checked": True,
            "rescue_as_release_refused": True,
            "decision_bytes": len(p.encoded(decision)), "new_receipt_tamper_denials": len(original),
            "missing_or_changed_pin_denials": 2 * len(first.REQUIRED_SIGNED_FILES),
            "refused_targets_and_baselines": [338, 339, 340, 341, 342, 343, 344],
            "reversed": [345, 344, 343, 342, 341, 339, 338, 337], "tampered_runtime_refused": True,
            "invalid_trust_and_no_migration_refused": True, "drift_and_expiry_refused": True,
            "positive_path": "in memory, signature and migration mocked, synthetic readiness",
            "legacy_tab_overwrite": "FINDING", "hidden_web_gps": "paused",
            "fallback_337_policy_mismatch": "FINDING", "release_authorized": False,
        }, sort_keys=True))


if __name__ == "__main__":
    unittest.main()
