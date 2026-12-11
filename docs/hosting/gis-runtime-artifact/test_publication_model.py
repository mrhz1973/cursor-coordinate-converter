"""Offline tests of the reference model; synthetic trust and endpoint inputs."""
import unittest
from dataclasses import asdict, replace
import publication_model as m


def snapshot(build, content):
    return m.Snapshot(m.Identity(
        source_commit=("%040x" % build), git_blob_oid=("%040x" % (build+100)),
        sha256=m.sha(content), size_bytes=len(content), build=build,
        block_id="SYNTHETIC-FIXTURE"), content)


def manifest(snap, main="a"*40):
    return dict(asdict(snap.identity), schema=m.SCHEMA, filename=m.RUNTIME,
                observed_local_main=main, release_authorized=False,
                scope="CANDIDATE_PREPARATION_ONLY")


def proof(snap):
    i=snap.identity
    return m.EndpointProof(200,200,i.sha256,i.sha256,i.size_bytes,i.size_bytes,True,True)


class ModelTests(unittest.TestCase):
    def setUp(self):
        self.old=snapshot(1,b"fixture old")
        self.new=snapshot(2,b"fixture new")
        self.data=manifest(self.new)
        self.observation=m.AuthorityObservation(
            m.REPO,"a"*40,self.new.identity,True,True,True)
        self.approval=m.Approval(
            self.new.identity,self.old.identity,"PASS_SCOPED","GPT_SUBSTITUTE_PASS_SCOPED",
            "synthetic-evidence","b"*64,True)
        self.model=m.ReleaseModel(self.old,proof(self.old))

    def begin(self, data=None, content=None, obs=None, approval=None):
        self.model.begin(self.data if data is None else data,
                         self.new.content if content is None else content,
                         self.observation if obs is None else obs,
                         self.approval if approval is None else approval)

    def switched(self):
        self.begin()
        self.model.switch(self.observation.main_sha)

    def fail_begin(self, **kw):
        with self.assertRaises(m.Stop):
            self.begin(**kw)
        self.assertEqual(self.model.phase,"IDLE")
        self.assertEqual(self.model.active,self.old)

    def test_success_and_backup(self):
        self.switched()
        self.assertTrue(self.model.verify(proof(self.new)))
        self.model.finish()
        self.assertEqual(self.model.active,self.new)
        self.assertEqual(self.model.completed_backups,[self.old])
        self.assertEqual(self.model.phase,"IDLE")

    def test_docs_head_change_same_runtime(self):
        obs=replace(self.observation,main_sha="c"*40)
        self.begin(data=manifest(self.new,"c"*40),obs=obs)
        self.model.switch(obs.main_sha)
        self.assertTrue(self.model.verify(proof(self.new)))
        self.model.finish()
        self.assertEqual(self.model.active,self.new)

    def test_self_approval_rejected(self):
        self.fail_begin(data=dict(self.data,release_authorized=True))

    def test_missing_authority(self):
        self.fail_begin(obs={})

    def test_missing_approval(self):
        self.fail_begin(approval={})

    def test_other_approved_baseline(self):
        self.fail_begin(approval=replace(self.approval,baseline=self.new.identity))

    def test_approval_denied(self):
        self.fail_begin(approval=replace(self.approval,allowed=False))

    def test_qa_not_pass(self):
        self.fail_begin(approval=replace(self.approval,candidate_qa="INCOMPLETE"))

    def test_review_not_pass(self):
        self.fail_begin(approval=replace(self.approval,review="PENDING"))

    def test_evidence_missing(self):
        self.fail_begin(approval=replace(self.approval,evidence_sha256=""))

    def test_approval_other_identity(self):
        self.fail_begin(approval=replace(self.approval,identity=self.old.identity))

    def test_origin_mismatch(self):
        self.fail_begin(obs=replace(self.observation,repository="other/repo"))

    def test_remote_unverified(self):
        self.fail_begin(obs=replace(self.observation,remote_verified=False))

    def test_ancestry_missing(self):
        self.fail_begin(obs=replace(self.observation,source_is_ancestor=False))

    def test_nonregular_entry(self):
        self.fail_begin(obs=replace(self.observation,runtime_entry_regular=False))

    def test_head_mismatch(self):
        self.fail_begin(obs=replace(self.observation,main_sha="d"*40))

    def test_authority_other_blob(self):
        other=replace(self.new.identity,git_blob_oid="d"*40)
        self.fail_begin(obs=replace(self.observation,identity=other))

    def test_changed_payload(self):
        self.fail_begin(content=b"fixture bad")

    def test_wrong_size(self):
        self.fail_begin(data=dict(self.data,size_bytes=1))

    def test_wrong_filename(self):
        self.fail_begin(data=dict(self.data,filename="another.html"))

    def test_extra_manifest_field(self):
        self.fail_begin(data=dict(self.data,extra="untrusted"))

    def test_bool_not_build_number(self):
        self.fail_begin(data=dict(self.data,build=True))

    def test_old_build_rejected(self):
        candidate=snapshot(1,b"different fixture")
        obs=replace(self.observation,identity=candidate.identity)
        app=replace(self.approval,identity=candidate.identity)
        self.fail_begin(data=manifest(candidate),content=candidate.content,obs=obs,approval=app)

    def test_bad_baseline_readiness(self):
        with self.assertRaises(m.Stop):
            m.ReleaseModel(self.old,replace(proof(self.old),https_status=503))

    def test_concurrent_rejected(self):
        self.begin()
        with self.assertRaises(m.Stop):self.begin()
        self.assertEqual(self.model.active,self.old)

    def test_head_drift_before_switch(self):
        self.begin()
        with self.assertRaises(m.Stop):self.model.switch("d"*40)
        self.model.abort()
        self.assertEqual(self.model.active,self.old)

    def test_abort_before_switch(self):
        self.begin()
        self.model.abort()
        self.assertEqual(self.model.active,self.old)
        self.assertEqual(self.model.phase,"IDLE")

    def test_baseline_change_before_switch(self):
        self.begin()
        self.model.active=snapshot(3,b"unexpected concurrent fixture")
        with self.assertRaises(m.Stop):self.model.switch(self.observation.main_sha)

    def test_finish_without_readiness(self):
        self.switched()
        with self.assertRaises(m.Stop):self.model.finish()

    def test_https_hash_fail_then_rollback(self):
        self.switched()
        self.assertFalse(self.model.verify(replace(proof(self.new),https_sha256="0"*64)))
        self.model.rollback()
        self.model.verify_rollback(proof(self.old))
        self.assertEqual(self.model.active,self.old)

    def test_https_length_fail(self):
        self.switched()
        self.assertFalse(self.model.verify(replace(proof(self.new),https_bytes=1)))

    def test_origin_not_verified(self):
        self.switched()
        self.assertFalse(self.model.verify(replace(proof(self.new),canonical_origins_verified=False)))

    def test_service_not_ready(self):
        self.switched()
        self.assertFalse(self.model.verify(replace(proof(self.new),service_ready=False)))

    def test_rollback_no_overwrite_conflict(self):
        self.switched()
        other=snapshot(3,b"unexpected concurrent fixture")
        self.model.active=other
        with self.assertRaises(m.Stop):self.model.rollback()
        self.assertEqual(self.model.active,other)

    def test_rollback_bad_backup(self):
        self.switched()
        self.model.backup=replace(self.old,content=b"corrupted")
        with self.assertRaises(m.Stop):self.model.rollback()
        self.assertEqual(self.model.active,self.new)

    def test_rollback_not_ready(self):
        self.switched()
        self.model.rollback()
        with self.assertRaises(m.Stop):
            self.model.verify_rollback(replace(proof(self.old),http_status=503))
        self.assertEqual(self.model.phase,"ROLLBACK_SWITCHED")

    def test_static_scope(self):
        for path in m.COMPAT_ASSETS | {"/gis","/coordinate_converter%20Claude.html"}:
            self.assertTrue(m.static_route("GET",path))
            self.assertTrue(m.static_route("HEAD",path))
            self.assertFalse(m.static_route("POST",path))

    def test_static_scope_rejects_other_paths(self):
        for path in ("/","/docs/README.md","/.git/config","/backup/runtime.html",
                     "/candidate.json","/assets/../docs/README.md",
                     "/assets/unapproved.png","//gis","/gis/","/assets/"):
            self.assertFalse(m.static_route("GET",path))


if __name__=="__main__":
    unittest.main(verbosity=2)
