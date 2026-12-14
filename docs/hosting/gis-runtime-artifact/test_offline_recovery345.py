"""Interrupt actual local publication at durable boundaries using pinned bytes.

Synthetic local approval only. The original and the offline rescue must
never be interchangeable, even after a second interrupted recovery.
"""
from dataclasses import asdict, replace
import os
from pathlib import Path
import subprocess
import tempfile
import unittest
from unittest.mock import patch

import artifact_publisher as p
import emergency_337 as em
import publication_model as m
from test_artifact_publisher import HEAD, proof, put


class StopHere(Exception):
    pass


class OfflineRecovery(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        def load(identity):
            data = subprocess.check_output(["git", "--no-lazy-fetch", "show",
                                            identity.source_commit + ":" + m.RUNTIME])
            snap = m.Snapshot(identity, data)
            snap.validate()
            return snap
        cls.old = load(em.ORIGINAL)
        cls.new = load(em.TARGET)
        cls.rescue = em.reconstruct(cls.old)
        cls.packet = dict(asdict(em.TARGET), schema=m.SCHEMA, filename=m.RUNTIME,
                          observed_local_main=HEAD, release_authorized=False,
                          scope="CANDIDATE_PREPARATION_ONLY")

    def setUp(self):
        folder = tempfile.TemporaryDirectory(prefix="gis-recovery-")
        self.addCleanup(folder.cleanup)
        root = Path(folder.name)
        private = root / "private"
        public = root / "public"
        private.mkdir(mode=0o700)
        public.mkdir(mode=0o700)
        self.active = public / m.RUNTIME
        self.record = private / p.STATE
        self.tx = private / p.JOURNAL
        self.restore = private / ("backup-" + em.RESCUE.sha256 + ".html")
        self.backup = private / ("backup-" + em.ORIGINAL.sha256 + ".html")
        put(self.active, self.old.content, 0o644)
        put(self.record, p.encoded(asdict(em.ORIGINAL)))
        self.approval = m.Approval(em.TARGET, em.ORIGINAL, "PASS_SCOPED",
                                   "GPT_SUBSTITUTE_PASS_SCOPED", "fixture-only", "f"*64, True)
        self.publisher = p.Publisher(root, self, proof, lambda: self.approval)

    def observe(self, manifest, content):
        return m.AuthorityObservation(m.REPO, HEAD, em.TARGET, True, True, True)

    def fresh_main(self):
        return HEAD

    def interrupt(self, method="_set_current"):
        with patch.object(self.publisher, method, side_effect=StopHere):
            with self.assertRaises(StopHere):
                self.publisher.publish(self.packet, self.new.content)
        self.assertTrue(self.tx.exists())
        self.assertEqual(self.backup.read_bytes(), self.old.content)
        self.assertEqual(self.restore.read_bytes(), self.rescue.content)

    def result(self, snap):
        self.assertEqual(self.active.read_bytes(), snap.content)
        self.assertEqual(p.identity(p.decoded(self.record.read_bytes())), snap.identity)
        self.assertEqual(self.backup.read_bytes(), self.old.content)
        self.assertFalse(self.tx.exists())
        self.assertEqual(self.publisher.recover(), "NO_PENDING_TRANSACTION")

    def test_pinned_offline_recipe(self):
        with self.assertRaises(m.Stop):
            em.reconstruct(self.new)
        with self.assertRaises(m.Stop):
            em.reconstruct(replace(self.old, content=self.old.content[:-1]))
        with patch.object(em, "DELTA", em.DELTA[:-1]):
            with self.assertRaises(m.Stop):
                em.reconstruct(self.old)
        for before, after in ((em.ORIGINAL, em.RESCUE),
                              (em.ORIGINAL, replace(em.TARGET, build=344)),
                              (replace(em.RESCUE, source_commit="1"*40), em.TARGET)):
            with self.assertRaises(m.Stop):
                em.emergency_needed(before, after)

    def test_before_switch_original_untouched(self):
        inode = self.active.stat().st_ino
        with patch.object(self, "fresh_main", side_effect=StopHere):
            with self.assertRaises(StopHere):
                self.publisher.publish(self.packet, self.new.content)
        self.assertEqual(self.publisher.recover(), "BASELINE_RETAINED_VERIFIED")
        self.assertEqual(inode, self.active.stat().st_ino)
        self.result(self.old)

    def test_interrupted_after_switch_or_during_rescue(self):
        self.interrupt()
        with patch.object(self.publisher, "_set_current", side_effect=StopHere):
            with self.assertRaises(StopHere):
                self.publisher.recover()
        self.assertEqual(self.active.read_bytes(), self.rescue.content)
        inode = self.active.stat().st_ino
        self.assertEqual(self.publisher.recover(), "ROLLED_BACK_VERIFIED")
        self.assertEqual(inode, self.active.stat().st_ino)
        self.result(self.rescue)

    def test_refuse_downgrade_or_changed_journal(self):
        self.interrupt()
        journal = p.decoded(self.tx.read_bytes())
        for mutation in (dict(journal, recovery=asdict(em.ORIGINAL)),
                         dict(journal, target=asdict(replace(em.TARGET, build=344))),
                         dict(journal, schema="TMAR_GIS_TRANSACTION_V1")):
            if mutation["schema"].endswith("V1"):
                mutation.pop("recovery")
            put(self.tx, p.encoded(mutation))
            with self.assertRaises(m.Stop):
                self.publisher.recover()
            self.assertEqual(self.active.read_bytes(), self.new.content)
            self.assertTrue(self.tx.exists())

    def test_refuse_corrupt_or_missing_backups(self):
        self.interrupt()
        for path, snap in ((self.restore, self.rescue), (self.backup, self.old)):
            put(path, b"broken")
            with self.assertRaises(m.Stop):
                self.publisher.recover()
            path.unlink()
            with self.assertRaises(FileNotFoundError):
                self.publisher.recover()
            self.assertTrue(self.tx.exists())
            self.assertEqual(self.active.read_bytes(), self.new.content)
            put(path, snap.content)
        self.assertEqual(self.publisher.recover(), "ROLLED_BACK_VERIFIED")
        self.result(self.rescue)

    def test_rescue_readiness_failure_keeps_journal(self):
        self.interrupt()
        with patch.object(self.publisher, "readiness", return_value=None):
            with self.assertRaisesRegex(m.Stop, "rollback readiness"):
                self.publisher.recover()
        self.assertTrue(self.tx.exists())
        self.assertEqual(self.active.read_bytes(), self.rescue.content)
        self.assertEqual(self.publisher.recover(), "ROLLED_BACK_VERIFIED")
        self.result(self.rescue)

    def test_committed_recheck(self):
        self.interrupt("_clear_journal")
        self.assertEqual(self.publisher.recover(), "RECOVERED_COMMIT_VERIFIED")
        self.result(self.new)

    def test_failed_committed_recheck(self):
        self.interrupt("_clear_journal")
        with patch.object(self.publisher, "readiness",
                          side_effect=lambda s: proof(s) if s == self.rescue else None):
            self.assertEqual(self.publisher.recover(), "ROLLED_BACK_VERIFIED")
        self.result(self.rescue)


if __name__ == "__main__":
    unittest.main()
