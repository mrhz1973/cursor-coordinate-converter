"""Local end-to-end candidate pipeline using the exact Git blobs.

Independent GitHub read-only verification, real HTTP loopback, publisher
and request framing. Approval issuance and HTTPS/service readiness are
synthetic in this fixture. No VPS access, install or production approval.
"""
from dataclasses import asdict
from pathlib import Path
import http.client
import io
import json
import os
import subprocess
import tempfile
import threading

import artifact_publisher as p
from fixture_approval import FixtureApprovalReader
import git_authority as a
import prepare_artifact as prep
import publication_model as m
import release_intake as intake
import static_runtime as static
import verify_build338_evidence as evidence
from verify_real_candidate import ROOT, SOURCE, BASE, OLD_SHA, NEW_SHA, BLOB

ASSETS = {
    "coverage-tiles.svg": "881f1a0a5b5190428b68dced4869af5af6c2933f300afa3481632a287c2e935e",
    "measure-distance.svg": "c16fe0ec3dfa190f276bb91e1b35743eda963d569f1ffd887e1cd17c471edd47",
    "measure-polygon.png": "0023737969b9bd853684f90ef0398ae60cd1cc42ef0af0cd2c25d4ec02cc8675",
    "waypoint-map.png": "cb894d71d47392fdfde43177d45994e648fae4555ca3b7b09749bab074021b8d",
}


def git_blob(ref,path):
    return subprocess.check_output(["git","-C",str(ROOT),"show",ref+":"+path])


def write(path,data,mode):
    path.write_bytes(data)
    path.chmod(mode)


def run():
    m.require(os.geteuid()!=0,"unprivileged fixture only")
    receipt=evidence.verify()
    m.require(receipt["release_authorized"] is False,"evidence not approval")
    head=receipt["observed_main"]
    data,manifest=prep.candidate(ROOT,SOURCE,head,BLOB,NEW_SHA,11562774,338,"GPS-REC-HUD-A")
    observer=a.GitAuthority(ROOT)
    old=m.Snapshot(m.Identity(BASE,"073ec70d00d6131ba80739715e296c3b1057c2eb",
                   OLD_SHA,11557899,337,"GPS-REC-HUD-A"),git_blob(BASE,m.RUNTIME))
    old.validate()
    new=m.candidate_identity(manifest,data)
    assets={}
    for name,digest in ASSETS.items():
        path="assets/"+name
        b=git_blob(BASE,path)
        m.require(m.sha(b)==digest and git_blob(SOURCE,path)==b and
                  git_blob(head,path)==b,"fixed compatibility asset mismatch")
        assets[name]=b
    results=[]
    for case,fail_new in (("PUBLISH",False),("ROLLBACK",True)):
        with tempfile.TemporaryDirectory(prefix="tmar-gis-pipeline-fixture-") as temp:
            root=Path(temp)
            private=root/"private";private.mkdir(mode=0o700)
            public=root/"public";public.mkdir(mode=0o755);public.chmod(0o755)
            asset_dir=public/"assets";asset_dir.mkdir(mode=0o755);asset_dir.chmod(0o755)
            write(public/m.RUNTIME,old.content,0o644)
            for name,b in assets.items():write(asset_dir/name,b,0o644)
            # Fixture-only trusted approval, derived from checked evidence but
            # not issued by any production authority.
            ev=p.encoded(receipt)
            app=m.Approval(new.identity,old.identity,"PASS_SCOPED","GPT_SUBSTITUTE_PASS_SCOPED",
                           "fixture-only-not-production",m.sha(ev),True)
            write(private/p.STATE,p.encoded(asdict(old.identity)),0o600)
            write(private/p.EVIDENCE,ev,0o600)
            write(private/p.APPROVAL,p.encoded(asdict(app)),0o600)
            files=static.StaticFiles(public,os.geteuid())
            server=static.FixtureServer(files)
            thread=threading.Thread(target=server.serve_forever,
                                    kwargs={"poll_interval":0.02},daemon=True)
            thread.start()
            try:
                def get(path):
                    conn=http.client.HTTPConnection("127.0.0.1",server.server_port,timeout=10)
                    try:
                        conn.request("GET",path)
                        r=conn.getresponse()
                        return r.status,r.read()
                    finally:conn.close()
                def proof(snap):
                    status,body=get(static.RUNTIME_PATH+"?v="+snap.identity.sha256[:12])
                    digest=m.sha(body)
                    # Only HTTP is real in this fixture. The second status is
                    # an injected readiness result, never claimed as real TLS.
                    return m.EndpointProof(status,503 if fail_new and snap.identity==new.identity
                                           else status,digest,digest,len(body),len(body),True,True)
                def assert_runtime(expected):
                    status,body=get(static.RUNTIME_PATH)
                    m.require(status==200 and body==expected.content,"served runtime mismatch")
                assert_runtime(old)
                pub=p.Publisher(root,observer,proof,FixtureApprovalReader(private))
                frame=intake.encode_request(manifest,data)
                outcome=intake.submit(pub,io.BytesIO(frame))
                expected=old if fail_new else new
                m.require(outcome==("ROLLED_BACK_VERIFIED" if fail_new
                                    else "TECHNICAL_RELEASE_VERIFIED"),"transaction result")
                assert_runtime(expected)
                m.require(json.loads((private/p.STATE).read_text())==asdict(expected.identity),
                          "private state mismatch")
                m.require(not (private/p.JOURNAL).exists(),"pending journal")
                m.require((private/("backup-"+OLD_SHA+".html")).read_bytes()==old.content,
                          "private backup mismatch")
                for name,b in assets.items():
                    status,body=get("/assets/"+name)
                    m.require(status==200 and body==b,"compatibility asset response")
                for path in ("/","/docs/README.md","/.git/config","/candidate.json",
                             "/private/current.json","/private/backup-"+OLD_SHA+".html"):
                    m.require(get(path)[0]==404,"private or unlisted path exposed")
                results.append({"case":case,"result":"PASS_SCOPED","outcome":outcome,
                                "served_sha256":expected.identity.sha256,
                                "served_bytes":expected.identity.size_bytes,
                                "assets_verified":len(assets),"private_paths_denied":6})
            finally:
                server.shutdown();server.server_close();thread.join(timeout=3);files.close()
    m.require(observer.fresh_main()==head,"HEAD drift after fixture")
    print(json.dumps({"scope":"local unprivileged integration; real GitHub provenance/evidence and loopback HTTP; synthetic approval and HTTPS readiness",
                      "observed_main":head,"evidence_commit":evidence.EVIDENCE_COMMIT,
                      "release_authorized":False,"production_mutations":False,
                      "results":results},sort_keys=True))


if __name__=="__main__":
    run()
