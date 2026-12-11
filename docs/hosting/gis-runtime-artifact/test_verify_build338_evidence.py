"""Pinned historical evidence tests, no deployment or new QA."""
import unittest
import verify_build338_evidence as e
import publication_model as m

class EvidenceTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.files={name:e.git("show",e.EVIDENCE_COMMIT+":"+e.PREFIX+name)
                   for name in e.PINNED}
    def test_original_evidence(self):
        receipt=e.verify_bytes(self.files)
        self.assertEqual(receipt["hud_cases_verified"],26)
        self.assertEqual(receipt["finalization_cases_verified"],8)
        self.assertEqual(receipt["zoom_suite_receipts_verified"],4)
        self.assertFalse(receipt["release_authorized"])
    def test_each_tampered_file_rejected(self):
        for name in self.files:
            with self.subTest(name=name):
                changed=dict(self.files)
                changed[name]+=b" "
                with self.assertRaises(m.Stop):e.verify_bytes(changed)
    def test_missing_file_rejected(self):
        changed=dict(self.files);changed.pop("REVIEW.md")
        with self.assertRaises(m.Stop):e.verify_bytes(changed)
    def test_extra_file_rejected(self):
        changed=dict(self.files,extra=b"untrusted")
        with self.assertRaises(m.Stop):e.verify_bytes(changed)

if __name__=="__main__":
    unittest.main(verbosity=2)
