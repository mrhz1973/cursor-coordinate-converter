"""Unprivileged filesystem tests; every mutation stays in an owned temp root."""
import json
import multiprocessing
import os
from pathlib import Path
from dataclasses import asdict, replace
import tempfile
import unittest

import artifact_publisher as p
import publication_model as m
from fixture_approval import FixtureApprovalReader


OLD = m.Snapshot(m.Identity("1"*40,"2"*40,m.sha(b"fixture old"),11,1,"TEST"),
                 b"fixture old")
NEW = m.Snapshot(m.Identity("3"*40,"4"*40,m.sha(b"fixture new"),11,2,"TEST"),
                 b"fixture new")
HEAD = "a"*40
MANIFEST = dict(asdict(NEW.identity),schema=m.SCHEMA,filename=m.RUNTIME,
                observed_local_main=HEAD,release_authorized=False,
                scope="CANDIDATE_PREPARATION_ONLY")
EVIDENCE_BYTES = b'{"fixture":"independent approval input"}\n'


class Authority:
    def __init__(self):
        self.head = HEAD
        self.calls = 0
    def observe(self, manifest, content):
        return m.AuthorityObservation(m.REPO,HEAD,NEW.identity,True,True,True)
    def fresh_main(self):
        self.calls += 1
        return self.head


def proof(s):
    i=s.identity
    return m.EndpointProof(200,200,i.sha256,i.sha256,i.size_bytes,i.size_bytes,True,True)


def make_approval():
    return asdict(m.Approval(NEW.identity,OLD.identity,"PASS_SCOPED","GPT_SUBSTITUTE_PASS_SCOPED",
                           "synthetic-evidence",m.sha(EVIDENCE_BYTES),True))


def put(path, data, mode=0o600):
    path.write_bytes(data)
    path.chmod(mode)


def child_attempt_lock(root, conn):
    try:
        with p.Publisher(root,Authority(),proof,FixtureApprovalReader(Path(root)/"private")).locked():
            conn.send("UNEXPECTED")
    except m.Stop:
        conn.send("STOP")
    finally:
        conn.close()


def child_interrupt(root, phase):
    class Interrupted(p.Publisher):
        def _set_current(self, private, prior, target):
            if phase == "before_commit":
                os._exit(73)
            super()._set_current(private,prior,target)
            if phase == "after_commit":
                os._exit(74)
        def _atomic(self, src_dir,dst_dir,name,data,mode,expected_old=None):
            super()._atomic(src_dir,dst_dir,name,data,mode,expected_old)
            if phase == "before_switch" and name == p.JOURNAL:
                os._exit(75)
    Interrupted(root,Authority(),proof,FixtureApprovalReader(Path(root)/"private")).publish(MANIFEST,NEW.content)


class PublisherTests(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory(prefix="tmar-artifact-publisher-test-")
        self.addCleanup(self.temp.cleanup)
        self.root=Path(self.temp.name)
        self.private=self.root/"private"
        self.public=self.root/"public"
        self.private.mkdir(mode=0o700)
        self.public.mkdir(mode=0o755)
        self.public.chmod(0o755)
        self.active=self.public/p.RUNTIME
        put(self.active,OLD.content,0o644)
        put(self.private/p.STATE,p.encoded(asdict(OLD.identity)))
        put(self.private/p.APPROVAL,p.encoded(make_approval()))
        put(self.private/p.EVIDENCE,EVIDENCE_BYTES)
        self.authority=Authority()
        self.pub=p.Publisher(self.root,self.authority,proof,FixtureApprovalReader(self.private))

    def publish(self,manifest=None,content=None):
        return self.pub.publish(MANIFEST if manifest is None else manifest,
                                NEW.content if content is None else content)

    def state(self):
        return json.loads((self.private/p.STATE).read_bytes())

    def journal(self):
        return self.private/p.JOURNAL

    def assert_old(self):
        self.assertEqual(self.active.read_bytes(),OLD.content)
        self.assertEqual(self.state(),asdict(OLD.identity))

    def assert_new(self):
        self.assertEqual(self.active.read_bytes(),NEW.content)
        self.assertEqual(self.state(),asdict(NEW.identity))

    def test_publish_exact(self):
        self.assertEqual(self.publish(),"TECHNICAL_RELEASE_VERIFIED")
        self.assert_new()
        self.assertFalse(self.journal().exists())
        backup=self.private/("backup-"+OLD.identity.sha256+".html")
        self.assertEqual(backup.read_bytes(),OLD.content)
        self.assertEqual(backup.stat().st_mode & 0o777,0o600)
        self.assertEqual(set(x.name for x in self.public.iterdir()),{p.RUNTIME})

    def test_wrong_approved_baseline(self):
        app=make_approval();app["baseline"]=asdict(NEW.identity)
        put(self.private/p.APPROVAL,p.encoded(app))
        with self.assertRaises(m.Stop):self.publish()
        self.assert_old()

    def test_missing_approved_baseline(self):
        app=make_approval();del app["baseline"]
        put(self.private/p.APPROVAL,p.encoded(app))
        with self.assertRaises(m.Stop):self.publish()
        self.assert_old()

    def test_denied_approval(self):
        app=make_approval();app["allowed"]=False
        put(self.private/p.APPROVAL,p.encoded(app))
        with self.assertRaises(m.Stop): self.publish()
        self.assert_old()

    def test_missing_approval(self):
        (self.private/p.APPROVAL).unlink()
        with self.assertRaises(FileNotFoundError): self.publish()
        self.assert_old()

    def test_tampered_evidence(self):
        put(self.private/p.EVIDENCE,b"tampered")
        with self.assertRaises(m.Stop): self.publish()
        self.assert_old()

    def test_untrusted_manifest_approval(self):
        with self.assertRaises(m.Stop):self.publish(dict(MANIFEST,release_authorized=True))
        self.assert_old()

    def test_tampered_payload(self):
        with self.assertRaises(m.Stop):self.publish(content=b"fixture bad")
        self.assert_old()

    def test_duplicate_approval_json(self):
        data=p.encoded(make_approval()).rstrip()
        put(self.private/p.APPROVAL,data[:-1]+b',"allowed":true}')
        with self.assertRaises(m.Stop):self.publish()
        self.assert_old()

    def test_bad_current_bytes(self):
        put(self.active,b"changed",0o644)
        with self.assertRaises(m.Stop):self.publish()
        self.assertEqual(self.active.read_bytes(),b"changed")

    def test_active_symlink(self):
        self.active.unlink()
        other=self.root/"outside"
        put(other,OLD.content,0o644)
        self.active.symlink_to(other)
        with self.assertRaises(OSError):self.publish()
        self.assertEqual(other.read_bytes(),OLD.content)

    def test_active_hardlink(self):
        other=self.root/"outside"
        os.link(self.active,other)
        with self.assertRaises(m.Stop):self.publish()
        self.assertEqual(other.read_bytes(),OLD.content)

    def test_approval_symlink(self):
        record=self.private/p.APPROVAL
        other=self.root/"outside"
        record.rename(other);record.symlink_to(other)
        with self.assertRaises(OSError):self.publish()
        self.assert_old()

    def test_approval_hardlink(self):
        os.link(self.private/p.APPROVAL,self.root/"outside")
        with self.assertRaises(m.Stop):self.publish()
        self.assert_old()

    def test_approval_wrong_mode(self):
        (self.private/p.APPROVAL).chmod(0o666)
        with self.assertRaises(m.Stop):self.publish()
        self.assert_old()

    def test_private_directory_mode(self):
        self.private.chmod(0o755)
        with self.assertRaises(m.Stop):self.publish()
        self.assert_old()

    def test_public_directory_mode(self):
        self.public.chmod(0o777)
        with self.assertRaises(m.Stop):self.publish()
        self.assert_old()

    def test_public_directory_symlink(self):
        other=self.root/"outside"
        self.public.rename(other);self.public.symlink_to(other,target_is_directory=True)
        with self.assertRaises(OSError):self.publish()
        self.assertEqual((other/p.RUNTIME).read_bytes(),OLD.content)

    def test_existing_bad_backup(self):
        put(self.private/("backup-"+OLD.identity.sha256+".html"),b"bad")
        with self.assertRaises(m.Stop):self.publish()
        self.assert_old()

    def test_head_drift_before_switch_and_recover(self):
        self.authority.head="b"*40
        with self.assertRaises(m.Stop):self.publish()
        self.assertTrue(self.journal().exists())
        self.assert_old()
        self.assertEqual(self.pub.recover(),"BASELINE_RETAINED_VERIFIED")
        self.assertFalse(self.journal().exists())

    def test_approval_changes_before_switch(self):
        original=self.authority.fresh_main
        def changed():
            app=make_approval();app["allowed"]=False
            put(self.private/p.APPROVAL,p.encoded(app))
            return original()
        self.authority.fresh_main=changed
        with self.assertRaises(m.Stop):self.publish()
        self.assert_old()
        self.assertTrue(self.journal().exists())

    def test_failed_readiness_rolls_back(self):
        def ready(s):
            return replace(proof(s),https_status=503) if s.identity==NEW.identity else proof(s)
        self.pub.readiness=ready
        self.assertEqual(self.publish(),"ROLLED_BACK_VERIFIED")
        self.assert_old()
        self.assertFalse(self.journal().exists())

    def test_readiness_exception_retains_journal(self):
        def ready(s):
            if s.identity==NEW.identity:raise RuntimeError("synthetic endpoint error")
            return proof(s)
        self.pub.readiness=ready
        with self.assertRaises(RuntimeError):self.publish()
        self.assertEqual(self.active.read_bytes(),NEW.content)
        self.assertTrue(self.journal().exists())
        self.pub.readiness=proof
        self.assertEqual(self.pub.recover(),"ROLLED_BACK_VERIFIED")
        self.assert_old()

    def test_rollback_readiness_fail_keeps_journal(self):
        calls=[]
        def ready(s):
            calls.append(s.identity)
            return proof(s) if len(calls)==1 else replace(proof(s),https_status=503)
        self.pub.readiness=ready
        with self.assertRaises(m.Stop):self.publish()
        self.assert_old()
        self.assertTrue(self.journal().exists())
        self.pub.readiness=proof
        self.assertEqual(self.pub.recover(),"BASELINE_RETAINED_VERIFIED")

    def test_backup_changes_before_commit(self):
        backup=self.private/("backup-"+OLD.identity.sha256+".html")
        def ready(s):
            if s.identity==NEW.identity:put(backup,b"corrupt")
            return proof(s)
        self.pub.readiness=ready
        with self.assertRaises(m.Stop):self.publish()
        self.assertTrue(self.journal().exists())
        self.assertEqual(self.active.read_bytes(),NEW.content)
        self.assertEqual(self.state(),asdict(OLD.identity))

    def test_baseline_not_ready(self):
        self.pub.readiness=lambda s:replace(proof(s),http_status=503)
        with self.assertRaises(m.Stop):self.publish()
        self.assert_old()
        self.assertFalse(self.journal().exists())

    def test_no_journal(self):
        self.assertEqual(self.pub.recover(),"NO_PENDING_TRANSACTION")
        self.assert_old()

    def test_lock_contention_real_process(self):
        ctx=multiprocessing.get_context("spawn")
        r,w=ctx.Pipe(duplex=False)
        self.addCleanup(r.close)
        with self.pub.locked():
            child=ctx.Process(target=child_attempt_lock,args=(str(self.root),w))
            child.start();w.close()
            try:
                self.assertTrue(r.poll(10))
                self.assertEqual(r.recv(),"STOP")
            finally:
                child.join(10)
                if child.is_alive():child.terminate();child.join()
            self.assertEqual(child.exitcode,0)
        self.assert_old()

    def interrupt(self,phase,code):
        ctx=multiprocessing.get_context("spawn")
        child=ctx.Process(target=child_interrupt,args=(str(self.root),phase))
        child.start()
        try:
            child.join(10)
        finally:
            if child.is_alive():child.terminate();child.join()
        self.assertEqual(child.exitcode,code)
        self.assertTrue(self.journal().exists())

    def test_process_exit_before_switch(self):
        self.interrupt("before_switch",75)
        self.assert_old()
        self.assertEqual(self.pub.recover(),"BASELINE_RETAINED_VERIFIED")
        self.assert_old()

    def test_process_exit_after_switch_before_commit(self):
        self.interrupt("before_commit",73)
        self.assertEqual(self.active.read_bytes(),NEW.content)
        self.assertEqual(self.state(),asdict(OLD.identity))
        self.assertEqual(self.pub.recover(),"ROLLED_BACK_VERIFIED")
        self.assert_old()

    def test_process_exit_after_commit(self):
        self.interrupt("after_commit",74)
        self.assert_new()
        self.assertEqual(self.pub.recover(),"RECOVERED_COMMIT_VERIFIED")
        self.assert_new()
        self.assertFalse(self.journal().exists())

    def test_recovery_refuses_unexpected_active(self):
        self.interrupt("before_commit",73)
        put(self.active,b"unexpected bytes",0o644)
        with self.assertRaises(m.Stop):self.pub.recover()
        self.assertEqual(self.active.read_bytes(),b"unexpected bytes")
        self.assertTrue(self.journal().exists())

    def test_recovery_refuses_bad_backup(self):
        self.interrupt("before_commit",73)
        backup=self.private/("backup-"+OLD.identity.sha256+".html")
        put(backup,b"corrupt")
        with self.assertRaises(m.Stop):self.pub.recover()
        self.assertEqual(self.active.read_bytes(),NEW.content)
        self.assertTrue(self.journal().exists())

    def test_recovery_refuses_bad_journal(self):
        self.interrupt("before_switch",75)
        put(self.journal(),b'{"schema":"invalid"}')
        with self.assertRaises(m.Stop):self.pub.recover()
        self.assert_old()
        self.assertTrue(self.journal().exists())

    def test_pending_journal_rejects_another_release(self):
        self.interrupt("before_switch",75)
        with self.assertRaises(m.Stop):self.publish()
        self.assert_old()


if __name__=="__main__":
    unittest.main(verbosity=2)
