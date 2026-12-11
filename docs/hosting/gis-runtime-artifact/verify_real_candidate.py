"""Explicit GitHub read-only integration test using pinned real 337/338 blobs.

All publication is inside TemporaryDirectory, with synthetic approval and
readiness. It never installs, updates a remote checkout, invokes systemd,
uses SSH or grants a production approval. Run unprivileged.
"""
from dataclasses import asdict
from pathlib import Path
import json
import os
import subprocess
import tempfile
import artifact_publisher as p
from fixture_approval import FixtureApprovalReader
import git_authority as a
import prepare_artifact as prep
import publication_model as m

ROOT = Path(__file__).resolve().parents[3]
SOURCE = "233ac011228d39ec6dfe1bf68bc461d5920d8ce8"
BASE = "02b5a7b80305057300b66047eaa940a59127281e"
OLD_SHA = "40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960"
NEW_SHA = "ed5878f9d37eecc4aa4309bc7fed51609904e5636558a3da838ba0c9f39cb9d0"
BLOB = "a67f7f688f66fb585745c20ed01c4b02ac9acbe4"


def run():
    m.require(os.geteuid()!=0,"unprivileged integration test only")
    authority=a.GitAuthority(ROOT)
    head=authority.fresh_main()
    data,manifest=prep.candidate(ROOT,SOURCE,head,BLOB,NEW_SHA,11562774,338,"GPS-REC-HUD-A")
    obs=authority.observe(manifest,data)
    m.require(obs.main_sha==head and obs.identity.sha256==NEW_SHA,"real provenance")
    old_data=subprocess.check_output(["git","-C",str(ROOT),"show",BASE+":"+m.RUNTIME])
    old=m.Snapshot(m.Identity(BASE,"073ec70d00d6131ba80739715e296c3b1057c2eb",
                   OLD_SHA,11557899,337,"GPS-REC-HUD-A"),old_data)
    old.validate()
    new=m.candidate_identity(manifest,data)
    results=[]
    for label,fail_new in [("PUBLISH",False),("ROLLBACK",True)]:
        with tempfile.TemporaryDirectory(prefix="tmar-gis-publisher-real-") as tmp:
            d=Path(tmp);private=d/"private";private.mkdir(mode=0o700)
            public=d/"public";public.mkdir(mode=0o755);public.chmod(0o755)
            active=public/m.RUNTIME;active.write_bytes(old.content);active.chmod(0o644)
            evidence=b'{"fixture_only":true,"not_a_live_release_approval":true}\n'
            approval=m.Approval(new.identity,old.identity,"PASS_SCOPED","GPT_SUBSTITUTE_PASS_SCOPED",
                                "fixture-only",m.sha(evidence),True)
            for name,content in [(p.STATE,p.encoded(asdict(old.identity))),
                                 (p.APPROVAL,p.encoded(asdict(approval))),(p.EVIDENCE,evidence)]:
                f=private/name;f.write_bytes(content);f.chmod(0o600)

            def proof(s):
                # Local file-derived fixture only, not HTTP or TLS evidence.
                b=active.read_bytes();h=m.sha(b)
                return m.EndpointProof(200,503 if fail_new and s.identity==new.identity else 200,
                                       h,h,len(b),len(b),True,True)

            pub=p.Publisher(d,authority,proof,FixtureApprovalReader(private))
            outcome=pub.publish(manifest,data)
            expected=old if fail_new else new
            m.require(outcome==("ROLLED_BACK_VERIFIED" if fail_new else
                      "TECHNICAL_RELEASE_VERIFIED"),"fixture outcome")
            m.require(active.read_bytes()==expected.content,"fixture bytes")
            m.require(json.loads((private/p.STATE).read_bytes())==asdict(expected.identity),
                      "fixture state")
            m.require(not (private/p.JOURNAL).exists(),"fixture journal cleared")
            m.require((private/("backup-"+old.identity.sha256+".html")).read_bytes()==old.content,
                      "fixture backup")
            results.append({"case":label,"result":"PASS_SCOPED","outcome":outcome,
                            "sha256":m.sha(active.read_bytes()),
                            "size_bytes":len(active.read_bytes())})
    print(json.dumps({"scope":"real GitHub provenance; isolated local filesystem; synthetic approval/readiness",
                      "observed_main":head,"source":SOURCE,"blob":BLOB,
                      "production_mutations":False,"results":results},sort_keys=True))


if __name__=="__main__":
    run()
