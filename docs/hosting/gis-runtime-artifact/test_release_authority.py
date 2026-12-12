"""Single integrated durable authority fixture; no VPS or production trust."""
from dataclasses import asdict
from pathlib import Path
import os
import subprocess
import tempfile
import unittest
from unittest.mock import patch

import approval_issuer as records
import artifact_publisher as p
from fixture_approval import FixtureApprovalReader
import git_authority as a
import publication_model as m
import release_authority as authority
import source_lifecycle as life


class DurableAuthorityIntegration(unittest.TestCase):
    def test_signed_decision_source_sync_revocation_and_publication(self):
        with tempfile.TemporaryDirectory(prefix="tmar-authority-test-") as tmp:
            root=Path(tmp)
            upstream=root/"upstream";upstream.mkdir()
            def git(repo,*args,data=None):
                return subprocess.check_output(
                    ["/usr/bin/git","-C",str(repo),*args],input=data,
                    stderr=subprocess.PIPE)
            git(upstream,"init","-b","main")
            git(upstream,"config","user.name","Fixture")
            git(upstream,"config","user.email","fixture@example.invalid")
            def commit(path,content):
                path=upstream/path
                path.parent.mkdir(parents=True,exist_ok=True)
                path.write_bytes(content)
                git(upstream,"add",str(path))
                git(upstream,"commit","-m","fixture")
                return git(upstream,"rev-parse","HEAD").decode().strip()
            def runtime_identity(build,data):
                ref=commit(m.RUNTIME,data)
                oid=git(upstream,"rev-parse",ref+":"+m.RUNTIME).decode().strip()
                return m.Identity(ref,oid,m.sha(data),len(data),build,"GPS-REC-HUD-A")
            migrated=runtime_identity(337,b"synthetic migration baseline")
            qualified="d"*64
            migration=p.encoded({
                "schema":"TMAR_GIS_MIGRATION_337_RECEIPT_V1","baseline":asdict(migrated),
                "migration":"PASS","parity_http_https":"PASS","rollback":"PASS",
                "isolation":"PASS","gis_only_scope":"PASS","production_channel":"PASS",
                "infrastructure_review":"GPT_SUBSTITUTE_PASS_SCOPED",
                "configuration_sha256":qualified})
            migration_commit=commit(records.GATE_PATH,migration)
            # Exercise the generic subsequent-release path, outside the 337 -> 341 gate.
            old=m.Snapshot(runtime_identity(342,b"synthetic runtime 342"),b"synthetic runtime 342")
            cache=root/"source"
            git(root,"clone","--no-checkout",str(upstream),str(cache))
            git(cache,"remote","set-url","origin",a.CANONICAL_URL)
            new=m.Snapshot(runtime_identity(343,b"synthetic runtime 343"),b"synthetic runtime 343")
            evidence_path="docs/orchestrator/evidence/fixture/QA.json"
            evidence=b'{"fixture_only":true}\n'
            evidence_commit=commit(evidence_path,evidence)
            now=1700000000
            decision=p.encoded({
                "schema":"TMAR_GIS_RELEASE_DECISION_V2","decision_id":"1"*32,
                "issued_at":now-1,"expires_at":now+3600,"candidate":asdict(new.identity),
                "baseline":asdict(old.identity),"evidence_commit":evidence_commit,
                "evidence_files":{evidence_path:m.sha(evidence)},
                "candidate_qa":"PASS_SCOPED","review":"EXTERNAL_PASS",
                "migration_receipt_commit":migration_commit,
                "migration_receipt_sha256":m.sha(migration),
                "configuration_sha256":qualified,"operator_authorized":True,"allowed":True})
            # A fresh ephemeral fixture key, never a real credential, never
            # stored in Git, never copied to any other environment.
            key=root/"fixture_key"
            subprocess.run(["/usr/bin/ssh-keygen","-q","-t","ed25519","-N","","-f",str(key)],
                           check=True,stdout=subprocess.PIPE,stderr=subprocess.PIPE)
            public=(root/"fixture_key.pub").read_bytes().split()
            trust=authority.PRINCIPAL.encode()+b" "+b" ".join(public[:2])+b"\n"
            decision_file=root/"signed.json"
            decision_file.write_bytes(decision)
            subprocess.run(["/usr/bin/ssh-keygen","-Y","sign","-f",str(key),
                            "-n",authority.NAMESPACE,str(decision_file)],
                           check=True,stdout=subprocess.PIPE,stderr=subprocess.PIPE)
            signature=(root/"signed.json.sig").read_bytes()
            commit(authority.DECISION,decision)
            commit(authority.SIGNATURE,signature)
            def observed():
                return git(upstream,"rev-parse","HEAD").decode().strip()
            def run(*args,**kwargs):
                args=tuple(str(upstream) if x==a.CANONICAL_URL else x for x in args)
                result=subprocess.run(["/usr/bin/git","-C",str(cache),
                    "-c","core.hooksPath=/dev/null",*args],input=kwargs.get("data"),
                    stdout=subprocess.PIPE,stderr=subprocess.PIPE,timeout=10)
                m.require(result.returncode==0,"fixture Git failed: "+args[0])
                return result.stdout
            self.assertEqual(life.synchronize(run,observed),"SOURCE_ADVANCED")
            head=observed()
            self.assertEqual(set(os.listdir(cache)),{".git"})
            def proof(snap):
                i=snap.identity
                return m.EndpointProof(200,200,i.sha256,i.sha256,i.size_bytes,i.size_bytes,True,True)
            def approval_at(ref):
                return authority.authorize_decision(cache,ref,
                    authority.blob(cache,ref,authority.DECISION,p.MAX_JSON),
                    authority.blob(cache,ref,authority.SIGNATURE,authority.MAX_SIGNATURE),
                    trust,qualified,proof,now=now)
            with patch.object(records,"BASELINE",migrated):
                approval,auth_evidence=approval_at(head)
                self.assertEqual(approval.identity,new.identity)
                self.assertEqual(approval.baseline,old.identity)
                bound=authority.BoundApprovalReader(lambda:approval,observed,clock=lambda:now)
                self.assertEqual(bound(),approval)
                with self.assertRaises(m.Stop):
                    authority.authorize_decision(cache,head,decision+b" ",signature,
                                                trust,qualified,proof,now=now)
                with self.assertRaises(m.Stop):
                    authority.authorize_decision(cache,head,decision,signature,
                                                trust,"e"*64,proof,now=now)
                with self.assertRaises(m.Stop):
                    authority.authorize_decision(cache,head,decision,signature,
                                                trust,qualified,proof,now=now+3600)
                # A docs-only HEAD change invalidates the old record but the
                # same still-current signed decision can be reissued.
                doc_head=commit("README.md",b"unrelated documentation")
                with self.assertRaises(m.Stop):bound()
                self.assertEqual(life.synchronize(run,observed),"SOURCE_ADVANCED")
                approval,auth_evidence=approval_at(doc_head)
                self.assertEqual(approval.identity,new.identity)
                # Run the existing transactional publisher with the new
                # bound approval adapter and local synthetic observations.
                state=root/"state";state.mkdir(mode=0o700)
                public_dir=state/"public";public_dir.mkdir(mode=0o755);public_dir.chmod(0o755)
                private=state/"private";private.mkdir(mode=0o700)
                def put(path,data,mode):
                    path.write_bytes(data);path.chmod(mode)
                put(public_dir/m.RUNTIME,old.content,0o644)
                put(private/p.STATE,p.encoded(asdict(old.identity)),0o600)
                put(private/p.APPROVAL,p.encoded(asdict(approval)),0o600)
                put(private/p.EVIDENCE,auth_evidence,0o600)
                manifest=dict(asdict(new.identity),schema=m.SCHEMA,filename=m.RUNTIME,
                              scope="CANDIDATE_PREPARATION_ONLY",observed_local_main=doc_head,
                              release_authorized=False)
                class Observer:
                    def fresh_main(self):return observed()
                    def observe(self,man,data):
                        assert man==manifest and data==new.content
                        return m.AuthorityObservation(m.REPO,observed(),new.identity,True,True,True)
                reader=authority.BoundApprovalReader(
                    FixtureApprovalReader(private),observed,clock=lambda:now)
                pub=p.Publisher(state,Observer(),proof,reader)
                self.assertEqual(pub.publish(manifest,new.content),"TECHNICAL_RELEASE_VERIFIED")
                self.assertEqual((public_dir/m.RUNTIME).read_bytes(),new.content)
                self.assertEqual(p.identity(p.decoded((private/p.STATE).read_bytes())),new.identity)
                self.assertFalse((private/p.JOURNAL).exists())
                with self.assertRaises(m.Stop):pub.publish(manifest,new.content)
                # Replacing/removing signed evidence cannot authorize a
                # new transaction using the previous approval.
                commit(evidence_path,b"changed evidence")
                with self.assertRaises(m.Stop):reader()
                self.assertEqual(life.synchronize(run,observed),"SOURCE_ADVANCED")
                with self.assertRaises(m.Stop):approval_at(observed())
                self.assertEqual((public_dir/m.RUNTIME).read_bytes(),new.content)
                self.assertEqual(set(os.listdir(cache)),{".git"})
            print("PASS_SCOPED real_fixture_signature_source_sync_bound_approval_transaction_revocation")
