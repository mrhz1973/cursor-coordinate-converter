"""Unprivileged tests for the authority candidate; no production records."""
from dataclasses import asdict,replace
import os
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

import approval_issuer as a
import artifact_publisher as p
import publication_model as m
import release_config as c
import verify_build338_evidence as v

OLD=m.Snapshot(m.Identity("1"*40,"2"*40,m.sha(b"old"),3,337,"GPS-REC-HUD-A"),b"old")
NEW=m.Identity("3"*40,"4"*40,m.sha(b"new"),3,338,"GPS-REC-HUD-A")
HEAD="a"*40


def fixture():
    gate={
        "schema":"TMAR_GIS_MIGRATION_337_RECEIPT_V1","baseline":asdict(OLD.identity),
        "migration":"PASS","parity_http_https":"PASS","rollback":"PASS",
        "isolation":"PASS","gis_only_scope":"PASS","production_channel":"PASS",
        "infrastructure_review":"GPT_SUBSTITUTE_PASS_SCOPED","configuration_sha256":"b"*64,
    }
    raw=p.encoded(gate)
    permit={
        "schema":"TMAR_GIS_BUILD338_PERMIT_V1","candidate":asdict(NEW),
        "baseline":asdict(OLD.identity),"runtime_evidence_commit":v.EVIDENCE_COMMIT,
        "migration_receipt_commit":"c"*40,"migration_receipt_sha256":m.sha(raw),
        "operator_authorized":True,"allowed":True,
    }
    receipt={
        "schema":"TMAR_GIS_EVIDENCE_OBSERVATION_V1",
        "source_commit":NEW.source_commit,"evidence_commit":v.EVIDENCE_COMMIT,
        "git_blob_oid":NEW.git_blob_oid,"sha256":NEW.sha256,
        "size_bytes":NEW.size_bytes,"build":338,"block_id":NEW.block_id,
        "hud_cases_verified":26,"finalization_cases_verified":8,
        "zoom_suite_receipts_verified":4,"inline_syntax_receipt":2,
        "review_receipt":"GPT_SUBSTITUTE_PASS_SCOPED",
        "external_review":"PENDING_POST_HOC",
        "scope":"PINNED_EXISTING_EVIDENCE_VERIFICATION_ONLY",
        "release_authorized":False,"pinned_evidence":dict(v.PINNED),"observed_main":HEAD,
    }
    proof=m.EndpointProof(200,200,OLD.identity.sha256,OLD.identity.sha256,3,3,True,True)
    return permit,receipt,raw,OLD,proof,HEAD


class IssuerTests(unittest.TestCase):
    def setUp(self):
        for name,value in (("BASELINE",OLD.identity),("CANDIDATE",NEW)):
            ctx=patch.object(a,name,value)
            ctx.start()
            self.addCleanup(ctx.stop)
        self.args=list(fixture())

    def derive(self):
        return a.derive(*self.args)

    def gate(self,**changes):
        raw=p.encoded(dict(p.decoded(self.args[2]),**changes))
        self.args[2]=raw
        self.args[0]["migration_receipt_sha256"]=m.sha(raw)

    def test_valid_synthetic_policy(self):
        approval,evidence=self.derive()
        record=p.read_approval_records(approval,evidence)
        self.assertEqual(record.identity,NEW)
        self.assertEqual(record.baseline,OLD.identity)
        self.assertTrue(record.allowed)

    def test_no_permit(self):
        self.args[0]={}
        with self.assertRaises(m.Stop):self.derive()

    def test_not_operator_authorized(self):
        self.args[0]["operator_authorized"]=False
        with self.assertRaises(m.Stop):self.derive()

    def test_denied(self):
        self.args[0]["allowed"]=1
        with self.assertRaises(m.Stop):self.derive()

    def test_wrong_candidate(self):
        self.args[0]["candidate"]=asdict(OLD.identity)
        with self.assertRaises(m.Stop):self.derive()

    def test_wrong_baseline(self):
        self.args[0]["baseline"]=asdict(NEW)
        with self.assertRaises(m.Stop):self.derive()

    def test_wrong_runtime_evidence_commit(self):
        self.args[0]["runtime_evidence_commit"]="f"*40
        with self.assertRaises(m.Stop):self.derive()

    def test_gate_digest(self):
        self.args[2]+=b" "
        with self.assertRaises(m.Stop):self.derive()

    def test_gate_required(self):
        for field in ("migration","parity_http_https","rollback","isolation",
                      "gis_only_scope","production_channel"):
            with self.subTest(field=field):
                self.args=list(fixture())
                self.gate(**{field:"HOLD"})
                with self.assertRaises(m.Stop):self.derive()

    def test_review_pending(self):
        self.gate(infrastructure_review="PENDING")
        with self.assertRaises(m.Stop):self.derive()

    def test_gate_baseline_mismatch(self):
        self.gate(baseline=asdict(NEW))
        with self.assertRaises(m.Stop):self.derive()

    def test_evidence_pins(self):
        self.args[1]["pinned_evidence"]={}
        with self.assertRaises(m.Stop):self.derive()

    def test_head_drift(self):
        self.args[5]="f"*40
        with self.assertRaises(m.Stop):self.derive()

    def test_baseline_not_ready(self):
        self.args[4]=replace(self.args[4],https_status=503)
        with self.assertRaises(m.Stop):self.derive()

    def test_wrong_baseline_payload(self):
        self.args[3]=m.Snapshot(OLD.identity,b"bad")
        with self.assertRaises(m.Stop):self.derive()

    def test_production_entrypoint_wrong_uid(self):
        with patch.object(c,"load_config",return_value=c.Roles(os.geteuid()+1,
                 os.geteuid()+2,os.geteuid()+3,os.geteuid()+4)):
            with self.assertRaises(m.Stop):a.issue()

    def directory(self):
        tmp=tempfile.TemporaryDirectory(prefix="tmar-issuer-tests-")
        self.addCleanup(tmp.cleanup)
        root=Path(tmp.name)
        root.chmod(0o2750)
        fd=os.open(root,os.O_RDONLY|os.O_DIRECTORY)
        self.addCleanup(os.close,fd)
        return root,fd

    def test_write_and_verify_pair(self):
        root,fd=self.directory()
        approval,evidence=self.derive()
        with a.issuer_lock(fd):a.write_pair(fd,approval,evidence)
        self.assertEqual((root/p.APPROVAL).read_bytes(),approval)
        self.assertEqual((root/p.EVIDENCE).read_bytes(),evidence)
        self.assertEqual((root/p.APPROVAL).stat().st_mode&0o777,0o640)

    def test_writer_refuses_symlink(self):
        root,fd=self.directory()
        (root/p.APPROVAL).symlink_to("absent")
        with a.issuer_lock(fd):
            with self.assertRaises(m.Stop):a.write_pair(fd,*self.derive())
        self.assertFalse((root/p.EVIDENCE).exists())

    def test_writer_refuses_hardlink(self):
        root,fd=self.directory()
        record=root/p.APPROVAL
        record.write_bytes(b"old");record.chmod(0o640)
        os.link(record,root/"alias")
        with a.issuer_lock(fd):
            with self.assertRaises(m.Stop):a.write_pair(fd,*self.derive())

    def test_interrupted_pair_fails_closed(self):
        root,fd=self.directory()
        with a.issuer_lock(fd):a.write_pair(fd,*self.derive())
        self.gate(configuration_sha256="e"*64)
        original=a._replace
        def fail(fd,name,*args):
            if name==p.APPROVAL:raise OSError("simulated interrupted pair")
            return original(fd,name,*args)
        with a.issuer_lock(fd),patch.object(a,"_replace",side_effect=fail):
            with self.assertRaises(OSError):a.write_pair(fd,*self.derive())
        with self.assertRaises(m.Stop):
            p.read_approval_records((root/p.APPROVAL).read_bytes(),(root/p.EVIDENCE).read_bytes())

    def test_lock_contention(self):
        _,fd=self.directory()
        with a.issuer_lock(fd):
            with self.assertRaises(BlockingIOError):
                with a.issuer_lock(fd):pass


class ConfigTests(unittest.TestCase):
    def test_distinct_roles(self):
        r=c.Roles(101,102,103,104)
        self.assertEqual(c.parse_config(p.encoded(dict(asdict(r),schema="TMAR_GIS_SERVICE_ROLES_V1"))),r)

    def test_reject_root_duplicate_bool(self):
        for roles in (c.Roles(0,2,3,4),c.Roles(1,1,3,4),c.Roles(True,2,3,4)):
            with self.subTest(roles=roles):
                with self.assertRaises(m.Stop):roles.validate()

    def test_extra_config_fields(self):
        raw=p.encoded({"schema":"TMAR_GIS_SERVICE_ROLES_V1",**asdict(c.Roles(1,2,3,4)),"path":"/tmp"})
        with self.assertRaises(m.Stop):c.parse_config(raw)

    def test_ambiguous_path(self):
        for path in ("relative","/tmp/../opt","//opt","/opt/"):
            with self.subTest(path=path):
                with self.assertRaises(m.Stop):
                    with c.protected_directory(path,0):pass

    def test_git_home_is_fixed_and_process_local(self):
        from contextlib import contextmanager
        @contextmanager
        def directory(path,owner,modes):
            self.assertEqual((path,owner),(c.GIT_HOME,0))
            yield 123
        with patch.object(c,"protected_directory",directory), \
             patch.object(c.os,"listdir",return_value=[c.GIT_CONFIG]), \
             patch.object(c,"read_record",return_value=c.GIT_CONFIG_BYTES), \
             patch.dict(os.environ,{},clear=True):
            c.configure_git_environment()
            self.assertEqual(os.environ["HOME"],c.GIT_HOME)
            self.assertEqual(os.environ["GIT_CONFIG_NOSYSTEM"],"1")
            os.environ["GIT_DIR"]="/tmp/untrusted"
            with self.assertRaises(m.Stop):c.configure_git_environment()

    def test_record_and_symlink_rejection(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp)
            path=root/c.PERMIT
            path.write_bytes(b"synthetic");path.chmod(0o600)
            fd=os.open(root,os.O_RDONLY|os.O_DIRECTORY)
            try:
                self.assertEqual(c.read_record(fd,c.PERMIT,os.geteuid(),(0o600,)),b"synthetic")
                path.unlink();path.symlink_to("missing")
                with self.assertRaises(OSError):c.read_record(fd,c.PERMIT,os.geteuid(),(0o600,))
            finally:os.close(fd)


if __name__=="__main__":
    unittest.main()
