"""Exercise the signer policy with synthetic records and mocked external checks."""

from dataclasses import asdict, replace
from pathlib import Path
import unittest
from unittest.mock import Mock, patch

import service_policy as policy


NOW = 1_800_000_000
REPO = Path("synthetic-gis-checkout")
HEAD = "a" * 40
EVIDENCE_COMMIT = "b" * 40
RECEIPT_COMMIT = "c" * 40
NONCE = "d" * 32
CONFIG = "e" * 64
TRUST = b"synthetic trust fixture"
EVIDENCE_PATH = "docs/orchestrator/evidence/synthetic-release/report.json"
NEXT = policy.model.Identity("f" * 40, "1" * 40, "2" * 64, 144, 347, "GIS-TEST-A")


class ServicePolicyTest(unittest.TestCase):
    def setUp(self):
        clock = patch.object(policy.time, "time", return_value=NOW)
        clock.start()
        self.addCleanup(clock.stop)

    def intent(self, baseline=None, target=None, **changes):
        if baseline is None:
            baseline = policy.first.BASELINE
        if target is None:
            target = policy.first.FIRST
        record = {
            "schema": "TMAR_GIS_WEB_INTENT_V1",
            "source": target.source_commit,
            "target": asdict(target),
            "receipt": RECEIPT_COMMIT,
            "evidence": (policy.first.EVIDENCE_COMMIT
                         if baseline == policy.first.BASELINE else EVIDENCE_COMMIT),
            "baseline": asdict(baseline),
            "review": "GPT_SUBSTITUTE_PASS_SCOPED",
            "nonce": NONCE,
            "requested_at": NOW,
            "valid_until": NOW + 7200,
        }
        return {**record, **changes}

    def successor_review(self, intent, **changes):
        record = {
            "schema": "TMAR_GIS_INDEPENDENT_REVIEW_V1",
            "target": intent["target"],
            "baseline": intent["baseline"],
            "qa": "PASS_SCOPED",
            "review": intent["review"],
            "rollback": "PASS",
            "evidence": intent["evidence"],
            "files": {EVIDENCE_PATH: "3" * 64},
            "head": HEAD,
            "nonce": intent["nonce"],
            "expires": intent["valid_until"],
        }
        return {**record, **changes}

    def request_from(self, raw):
        with patch.object(policy.auth, "blob", return_value=raw) as blob:
            result = policy.request(REPO, HEAD)
        blob.assert_called_once_with(REPO, HEAD, policy.REQUEST, 8192, optional=True)
        return result

    def test_request_reads_only_the_requested_head_and_allows_absence(self):
        intent = self.intent(valid_until=NOW + 86400)
        self.assertEqual(self.request_from(policy.encode(intent)), intent)
        self.assertIsNone(self.request_from(None))

    def test_request_rejects_noncanonical_nonobject_and_oversized_records(self):
        canonical = policy.encode(self.intent())
        records = {
            "whitespace": b" " + canonical,
            "duplicate field": b'{"nonce":"duplicate",' + canonical[1:],
            "array": b"[]\n",
            "oversized": b" " * 8193,
        }
        for label, raw in records.items():
            with self.subTest(label=label), self.assertRaises(ValueError):
                self.request_from(raw)

    def test_request_rejects_wrong_schema_and_field_set(self):
        missing = self.intent()
        del missing["nonce"]
        for intent in (missing, self.intent(scope="all"), self.intent(schema="other")):
            with self.subTest(fields=sorted(intent)), self.assertRaisesRegex(ValueError, "release request shape"):
                self.request_from(policy.encode(intent))

    def test_request_rejects_nonimmutable_commit_refs(self):
        for field in ("source", "receipt", "evidence"):
            for value in ("refs/heads/main", "F" * 40, "a" * 39, 42):
                with self.subTest(field=field, value=value), self.assertRaisesRegex(ValueError, "immutable request"):
                    self.request_from(policy.encode(self.intent(**{field: value})))

    def test_request_rejects_invalid_nonce_and_timestamp_types(self):
        changes = (
            {"nonce": "d" * 31},
            {"nonce": "G" * 32},
            {"nonce": None},
            {"requested_at": True},
            {"valid_until": str(NOW + 3600)},
            {"valid_until": float(NOW + 3600)},
        )
        for change in changes:
            with self.subTest(change=change), self.assertRaisesRegex(ValueError, "request id and time"):
                self.request_from(policy.encode(self.intent(**change)))

    def test_request_rejects_future_stale_and_excessively_long_windows(self):
        changes = (
            {"requested_at": 0},
            {"requested_at": NOW + 1},
            {"requested_at": NOW - 60, "valid_until": NOW},
            {"requested_at": NOW - 61, "valid_until": NOW - 1},
            {"valid_until": NOW + 86401},
        )
        for change in changes:
            with self.subTest(change=change), self.assertRaisesRegex(ValueError, "request lifetime"):
                self.request_from(policy.encode(self.intent(**change)))

    def test_policy_rejects_unscoped_review_and_mismatched_source(self):
        for change in ({"review": "PASS"}, {"source": "2" * 40}):
            with self.subTest(change=change), patch.object(policy.first, "verify") as verify:
                with self.assertRaisesRegex(ValueError, "review scope"):
                    policy.pinned_inputs(REPO, HEAD, self.intent(**change))
                verify.assert_not_called()

    def test_policy_rejects_malformed_target_or_baseline_identity(self):
        for field, value in (("baseline", []), ("target", {"build": 345})):
            intent = {**self.intent(), field: value}
            with self.subTest(field=field), self.assertRaisesRegex(ValueError, "identity record fields"):
                policy.pinned_inputs(REPO, HEAD, intent)

    def test_first_release_rejects_346_and_substituted_evidence_commit(self):
        intents = (self.intent(target=policy.VOYAGER), self.intent(evidence=EVIDENCE_COMMIT))
        with patch.object(policy.first, "verify") as verify:
            for intent in intents:
                with self.subTest(target=intent["target"]["build"], evidence=intent["evidence"]):
                    with self.assertRaisesRegex(ValueError, "first release"):
                        policy.pinned_inputs(REPO, HEAD, intent)
            verify.assert_not_called()

    def test_first_release_requires_the_complete_scoped_evidence_set(self):
        complete = policy.first.REQUIRED_SIGNED_FILES
        incomplete = dict(list(complete.items())[:-1])
        scenarios = ((True, complete), (False, incomplete))
        for authorized, evidence in scenarios:
            with self.subTest(authorized=authorized, count=len(evidence)):
                with patch.object(policy.first, "verify", return_value={"release_authorized": authorized}), \
                        patch.object(policy.first, "REQUIRED_SIGNED_FILES", evidence):
                    with self.assertRaisesRegex(ValueError, "first release evidence"):
                        policy.pinned_inputs(REPO, HEAD, self.intent())

    def test_second_release_rejects_a_skipped_build_and_replacement_346(self):
        replacement = replace(policy.VOYAGER, sha256="4" * 64)
        with patch.object(policy.auth, "pinned_blob") as pinned_blob:
            for target in (NEXT, replacement):
                with self.subTest(build=target.build), self.assertRaisesRegex(ValueError, "second release"):
                    policy.pinned_inputs(REPO, HEAD, self.intent(policy.first.FIRST, target))
            pinned_blob.assert_not_called()

    def test_second_release_rejects_missing_or_changed_pinned_evidence(self):
        intent = self.intent(policy.first.FIRST, policy.VOYAGER)
        with patch.object(policy.auth.v, "git"), \
                patch.object(policy.auth, "blob", return_value=b"synthetic wrong evidence bytes"):
            with self.assertRaisesRegex(ValueError, "immutable evidence missing or changed"):
                policy.pinned_inputs(REPO, HEAD, intent)

    def test_successor_must_follow_current_baseline_without_skipping(self):
        with patch.object(policy, "read") as read:
            for target in (policy.VOYAGER, replace(NEXT, build=348)):
                with self.subTest(build=target.build), self.assertRaisesRegex(ValueError, "next build"):
                    policy.pinned_inputs(REPO, HEAD, self.intent(policy.VOYAGER, target))
            read.assert_not_called()

    def test_successor_requires_an_independent_review_record(self):
        intent = self.intent(policy.VOYAGER, NEXT)
        with patch.object(policy, "read", side_effect=FileNotFoundError) as read:
            with self.assertRaises(FileNotFoundError):
                policy.pinned_inputs(REPO, HEAD, intent)
        self.assertEqual(read.call_args.args[0].name, NEXT.sha256 + ".json")

    def test_successor_uses_evidence_from_the_bound_review(self):
        intent = self.intent(policy.VOYAGER, NEXT)
        record = self.successor_review(intent)
        with patch.object(policy,"read",return_value=policy.encode(record)), \
             patch.object(policy,"previous_observation",return_value=(EVIDENCE_PATH,"3"*64)) as observed:
            self.assertEqual(policy.pinned_inputs(REPO, HEAD, intent), (NEXT, policy.VOYAGER, record["files"]))
            observed.assert_called_once_with(REPO,HEAD,intent,policy.VOYAGER,NEXT)

    def test_successor_cannot_substitute_or_omit_the_live_report(self):
        intent=self.intent(policy.VOYAGER, NEXT)
        rec=self.successor_review(intent)
        for value in [(EVIDENCE_PATH,"0"*64),("missing","3"*64)]:
            with patch.object(policy,"read",return_value=policy.encode(rec)), \
                 patch.object(policy,"previous_observation",return_value=value):
                with self.assertRaisesRegex(ValueError,"checkpoint"):
                    policy.pinned_inputs(REPO,HEAD,intent)
        with patch.object(policy,"read",return_value=policy.encode(rec)), \
             patch.object(policy,"previous_observation",side_effect=FileNotFoundError):
            with self.assertRaises(FileNotFoundError):policy.pinned_inputs(REPO,HEAD,intent)

    def test_validity_cannot_outlive_review(self):
        intent=self.intent(policy.VOYAGER, NEXT)
        rec=self.successor_review(intent,expires=intent["valid_until"]-10)
        with patch.object(policy,"read",return_value=policy.encode(rec)):
            with self.assertRaisesRegex(ValueError,"expiry mismatch"):
                policy.pinned_inputs(REPO,HEAD,intent)

    def test_346_stops_without_a_separate_live_345_report(self):
        intent=self.intent(policy.first.FIRST,policy.VOYAGER)
        with patch.object(policy.auth,"pinned_blob",return_value=b"data"), \
             patch.object(policy,"previous_observation",side_effect=FileNotFoundError):
            with self.assertRaises(FileNotFoundError):policy.pinned_inputs(REPO,HEAD,intent)


    def test_successor_review_rejects_nonce_head_evidence_and_identity_mismatch(self):
        intent = self.intent(policy.VOYAGER, NEXT)
        changes = {
            "nonce": "5" * 32,
            "head": "6" * 40,
            "evidence": "7" * 40,
            "baseline": asdict(policy.first.FIRST),
            "target": asdict(replace(NEXT, sha256="8" * 64)),
        }
        for field, value in changes.items():
            record = self.successor_review(intent, **{field: value})
            with self.subTest(field=field), patch.object(policy, "read", return_value=policy.encode(record)):
                with self.assertRaisesRegex(ValueError, "review binding"):
                    policy.pinned_inputs(REPO, HEAD, intent)

    def test_successor_review_requires_scoped_qa_review_rollback_and_unexpired_window(self):
        intent = self.intent(policy.VOYAGER, NEXT)
        changes = (
            {"qa": "PENDING"},
            {"review": "PASS"},
            {"rollback": "PENDING"},
            {"expires": NOW},
            {"expires": intent["valid_until"] + 1},
            {"expires": True},
        )
        for change in changes:
            record = self.successor_review(intent, **change)
            with self.subTest(change=change), patch.object(policy, "read", return_value=policy.encode(record)):
                with self.assertRaisesRegex(ValueError, "review binding"):
                    policy.pinned_inputs(REPO, HEAD, intent)

    def test_successor_review_rejects_empty_or_excessive_evidence_sets(self):
        intent = self.intent(policy.VOYAGER, NEXT)
        excess = {f"docs/orchestrator/evidence/synthetic/{i}.json": "3" * 64
                  for i in range(policy.auth.MAX_EVIDENCE_FILES + 1)}
        for files in ({}, [], excess):
            record = self.successor_review(intent, files=files)
            with self.subTest(count=len(files)), patch.object(policy, "read", return_value=policy.encode(record)):
                with self.assertRaisesRegex(ValueError, "review evidence"):
                    policy.pinned_inputs(REPO, HEAD, intent)

    def test_decision_rejects_stale_main_before_reading_any_release_data(self):
        with patch.object(policy.git, "GitAuthority") as authority, patch.object(policy.auth, "blob") as blob:
            authority.return_value.fresh_main.return_value = "9" * 40
            with self.assertRaisesRegex(ValueError, "upstream"):
                policy.decision(REPO, HEAD, self.intent(), TRUST, CONFIG, {"head": HEAD}, Mock())
            blob.assert_not_called()

    def test_decision_rejects_existing_decision_or_signature_before_qualification(self):
        for occupied in (policy.auth.DECISION, policy.auth.SIGNATURE):
            with self.subTest(occupied=occupied), patch.object(policy.git, "GitAuthority") as authority, \
                    patch.object(policy.prep, "git"), patch.object(policy.auth, "blob") as blob, \
                    patch.object(policy, "pinned_inputs") as pinned_inputs:
                authority.return_value.fresh_main.return_value = HEAD
                responses = {policy.TRUST: TRUST, occupied: b"synthetic existing record"}
                blob.side_effect = lambda repo, head, path, limit, optional=False: responses.get(path)
                with self.assertRaisesRegex(ValueError, "pending or prior decision"):
                    policy.decision(REPO, HEAD, self.intent(), TRUST, CONFIG, {"head": HEAD}, Mock())
                pinned_inputs.assert_not_called()


if __name__ == "__main__":
    unittest.main()
