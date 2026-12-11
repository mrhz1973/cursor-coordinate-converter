"""Single integrated verification of real immutable 339 evidence and repin.

Uses the canonical Git history at a pinned main HEAD. No production permit,
signature, record, VPS access or real endpoint readiness is created. Only
the already separated signature/migration and readiness inputs are mocked
to exercise the repinned decision path in memory.
"""
from dataclasses import asdict
import os
from pathlib import Path
import unittest
from unittest.mock import patch

import approval_issuer as records
import artifact_publisher as p
import publication_model as m
import release_authority as authority
import verify_build339_evidence as first


class FirstReleaseIntegration(unittest.TestCase):
    def test_exact_339_evidence_and_first_release_gate(self):
        repo=Path(os.environ["TMAR_FIXTURE_SOURCE"])
        head=os.environ["TMAR_FIXTURE_MAIN"]
        self.assertEqual(head,"bcc1bb2a13ad17ee8218a59b70ddfc8dfb40e397")
        decision={
            "schema":"TMAR_GIS_RELEASE_DECISION_V2","decision_id":"1"*32,
            "issued_at":1700000000,"expires_at":1700003600,
            "candidate":asdict(first.FIRST),"baseline":asdict(first.BASELINE),
            "evidence_commit":first.EVIDENCE_COMMIT,
            "evidence_files":dict(first.REQUIRED_SIGNED_FILES),
            "candidate_qa":"PASS_SCOPED","review":"GPT_SUBSTITUTE_PASS_SCOPED",
            "migration_receipt_commit":"c"*40,"migration_receipt_sha256":"d"*64,
            "configuration_sha256":"e"*64,"operator_authorized":True,"allowed":True,
        }
        now=1700000001
        def prove(snap):
            self.assertEqual(snap.identity,first.BASELINE)
            i=snap.identity
            return m.EndpointProof(200,200,i.sha256,i.sha256,
                                   i.size_bytes,i.size_bytes,True,True)
        def authorize(d):
            return authority.authorize_decision(
                repo,head,p.encoded(d),b"fixture-only",b"fixture-only",
                "e"*64,prove,now=now)
        # Unqualified input is denied by the real signature boundary.
        with self.assertRaises(m.Stop):
            authorize(decision)
        # No production receipt exists. These two mocks qualify only the
        # changed first-release logic, not real signing or migration.
        with patch.object(authority,"verify_signature"), \
             patch.object(authority,"migration_gate",return_value={"fixture_only":True}):
            with self.assertRaises(m.Stop):
                authorize(dict(decision,candidate=asdict(records.CANDIDATE)))
            with self.assertRaises(m.Stop):
                authorize(dict(decision,evidence_commit=head))
            missing=dict(decision["evidence_files"])
            missing.pop(first.PREFIX+"REVIEW.md")
            with self.assertRaises(m.Stop):
                authorize(dict(decision,evidence_files=missing))
            changed=dict(decision["evidence_files"])
            changed[first.PREFIX+"QA-RESULTS.json"]="0"*64
            with self.assertRaises(m.Stop):
                authorize(dict(decision,evidence_files=changed))
            approval,evidence=authorize(decision)
            self.assertEqual(approval.identity,first.FIRST)
            self.assertEqual(approval.baseline,first.BASELINE)
            self.assertEqual(approval.evidence_sha256,m.sha(evidence))
            receipt=p.decoded(evidence)["first_release_observation"]
            self.assertEqual(receipt["observed_main"],head)
            self.assertEqual(receipt["delta_browser_cases_verified"],15)
            self.assertEqual(receipt["historical_338"]["build"],338)
            self.assertEqual(receipt["historical_338"]["hud_cases_verified"],26)
            self.assertEqual(receipt["historical_338"]["finalization_cases_verified"],8)
            self.assertEqual(receipt["historical_338"]["zoom_suite_receipts_verified"],4)
            self.assertTrue(receipt["cumulative_reverse_exact"])
            self.assertFalse(receipt["release_authorized"])
        print("PASS_SCOPED exact_339_real_git_pins_reverse_receipts_and_superseded_338_rejection")


if __name__=="__main__":
    unittest.main()
