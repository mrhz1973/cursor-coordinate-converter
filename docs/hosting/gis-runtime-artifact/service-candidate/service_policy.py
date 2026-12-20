"""Independent signer policy. Read Git data only. Never import or execute a candidate.
The root-owned policy accepts an authenticated, scoped mandate and a fresh,
independently verified release, never an arbitrary byte string for signing.
"""
import base64
from dataclasses import asdict
import hashlib
import json
import os
from pathlib import Path
import secrets
import stat
import subprocess
import sys
import time

CODE=Path("/opt/tmar-gis-artifact")
SERVICE=Path("/opt/tmar-gis-web-signer")
RESULT=Path("/var/lib/tmar-gis-web-signer")
if __name__=="__main__":
    if not sys.flags.isolated or not sys.flags.no_site or os.getuid()==0 or len(sys.argv)!=1:
        raise SystemExit("isolated service required")
    sys.path[:0]=[str(SERVICE),str(CODE)]

import service_enrollment as en
import release_authority as auth
import release_config as cfg
import artifact_publisher as store
import publication_model as model
import git_authority as git
import prepare_artifact as prep
import endpoint_readiness as health
import verify_build345_evidence as first
from service_enrollment import require,sha,encode,decode

VOYAGER=model.Identity("1ff5465fcbea80647a17ccb2374a24a9e6f45ea9",
  "1c6b8d4957f3efa40e80b989158d4cc25c9f47b9","ea31cb68d3ef6a0b9d40027ef0af78a94df651f902c73fd143b3150765738d77",
  11581237,346,"GIS-CARTO-WEB-A")
REPORT="docs/orchestrator/evidence/2026-12-20-gis-carto-346/COMPATIBILITA.md"
REPORT_SHA="7e46197e7d61275660e806b5e9937a4f6db6cec02ee53c62bdd341891f938b43"
DIR="docs/hosting/gis-runtime-artifact/"
TRUST=DIR+"production-candidate/release-allowed-signers.public-candidate"
REQUEST=DIR+"production/RELEASE-REQUEST.json"
CARTO_PIN={"CARTO-346-QA.md":"18de58b67bb09e1e8614017098c9f19c072d627f9c8dc9e2d68c132bc2859068",
           "CartoReleaseCheck.swift":"c9547157319e99281145d33686000417b977fbaa99fd094a25b872c6ca9987da"}
PUBLIC_POLICY=("service_policy.py","service_enrollment.py","check_signer_possession.py",
               "tmar-gis-web-signer.service","tmar-gis-web-signer.timer")
def policy(files):
    return sha(encode({k:sha(files[k]) for k in PUBLIC_POLICY}))

def read(path,limit):
    with cfg.protected_directory(str(path.parent),0,(0o755,0o750)) as fd:
        stream=os.open(path.name,os.O_NOFOLLOW|os.O_RDONLY|os.O_NONBLOCK,dir_fd=fd)
        with os.fdopen(stream,"rb") as f:
            s=os.fstat(stream)
            require(s.st_uid==s.st_gid==0 and s.st_nlink==1 and stat.S_ISREG(s.st_mode)
                    and not s.st_mode&0o022 and 0<s.st_size<=limit,"protected "+path.name)
            data=f.read(limit+1)
            require(len(data)==s.st_size and s.st_ctime_ns==os.fstat(stream).st_ctime_ns,"changed root file")
            return data

def mandate():
    files={k:read(SERVICE/k,100000) for k in PUBLIC_POLICY}
    for k in PUBLIC_POLICY[-2:]:
        require(read(Path("/etc/systemd/system")/k,30000)==files[k],"unit mismatch")
    owner=read(SERVICE/"owner",256)
    service=read(CODE/cfg.TRUST_SIGNERS,256)
    m=read(SERVICE/"mandate.json",4096)
    d=decode(m)
    en.verify_enrollment(owner,service,read(SERVICE/"challenge",4096),read(SERVICE/"proof",4096),
        policy(files),d['head'],m,read(SERVICE/"approval",4096),registration=False)
    qualified=read(SERVICE/"qualified.json",100000)
    require(read(CODE/cfg.QUALIFIED_CONFIG,65)==(sha(qualified)+"\n").encode(),"qualified config")
    rotation=decode(qualified,100000)
    require(rotation["mandate"]==sha(m) and rotation["previous"]==en.CONFIG and
            rotation["signer"]==sha(service) and rotation["policy"]==policy(files),"rotation mismatch")
    for k,v in rotation["code"].items():
        require(Path(k).name==k and sha(read(CODE/k,150000))==v,"installed module")
    return service,sha(qualified),d

def request(repo,head):
    data=auth.blob(repo,head,REQUEST,8192,optional=True)
    if data is None: return
    r=decode(data,8192)
    require(set(r)=={"schema","source","target","receipt","evidence","baseline","review",
                     "nonce","requested_at","valid_until"} and r["schema"]=="TMAR_GIS_WEB_INTENT_V1",
            "release request shape")
    for field in ("receipt","evidence","source"):
        require(model.hexid(r[field],40),"immutable request")
    require(model.hexid(r["nonce"],32) and type(r["requested_at"])==type(r["valid_until"])==int,
            "request id and time")
    require(0<r["requested_at"]<=int(time.time())<r["valid_until"]<=r["requested_at"]+86400,
            "request lifetime")
    return r

def pinned_inputs(repo,head,r):
    target=store.identity(r["target"])
    baseline=store.identity(r["baseline"])
    require(target.source_commit==r["source"] and r["review"]=="GPT_SUBSTITUTE_PASS_SCOPED",
            "review scope")
    # The first two candidates are explicitly identified in the signed policy.
    if baseline==first.BASELINE:
        require(target==first.FIRST and r["evidence"]==first.EVIDENCE_COMMIT,"first release")
        require(first.verify(repo,head)["release_authorized"] is False
                and len(first.REQUIRED_SIGNED_FILES)==86,"first release evidence")
        evidence=dict(first.REQUIRED_SIGNED_FILES)
    elif baseline==first.FIRST:
        require(target==VOYAGER,"second release")
        for path,digest in CARTO_PIN.items():
            auth.pinned_blob(repo,"093cf10752cc738aa81c29a0350f2609734c4b30",head,DIR+"v2/"+path,digest,100000)
        new_path,new_digest=previous_observation(repo,head,r,baseline,target)
        evidence={REPORT:REPORT_SHA,new_path:new_digest}
        data=auth.pinned_blob(repo,r["evidence"],head,REPORT,REPORT_SHA,16384)
        require(b"CARTO_WEB_QUALIFICATION_PASS 345 346 345 346" in data
                and all(x.sha256.encode() in data for x in (baseline,target)),"CARTO regression")
    else:
        require(baseline.build>=346 and target.build==baseline.build+1,"next build")
        # No claims in Git alone may create an independent review.
        evidence=reviewed_successor(repo,head,r,baseline,target)
    return target,baseline,evidence

def reviewed_successor(repo,head,r,baseline,target):
    folder=Path("/var/lib/tmar-gis-web-reviews")
    data=read(folder/(target.sha256+".json"),32768)
    rec=decode(data)
    require(set(rec)=={"schema","target","baseline","qa","review","rollback","evidence","files",
                       "head","nonce","expires"} and rec["schema"]=="TMAR_GIS_INDEPENDENT_REVIEW_V1",
            "independent review schema")
    require(rec["target"]==asdict(target) and rec["baseline"]==asdict(baseline)
            and rec["head"]==head and rec["nonce"]==r["nonce"] and rec["evidence"]==r["evidence"]
            and rec["qa"]=="PASS_SCOPED" and rec["review"]==r["review"] and rec["rollback"]=="PASS"
            and type(rec["expires"])==int and time.time()<rec["expires"]<=r["valid_until"],
            "review binding")
    require(type(rec["files"])==dict and 0<len(rec["files"])<=auth.MAX_EVIDENCE_FILES,"review evidence")
    require(rec["expires"]==r["valid_until"],"review expiry mismatch")
    new_path,new_digest=previous_observation(repo,head,r,baseline,target)
    require(rec["files"].get(new_path)==new_digest,"successor checkpoint")
    return rec["files"]

def snapshot(repo,head,who):
    prep.git(repo,"merge-base","--is-ancestor",who.source_commit,head)
    b=auth.blob(repo,who.source_commit,model.RUNTIME,model.MAX_BYTES) if model.RUNTIME.isascii() else None
    require(prep.line(repo,"rev-parse",who.source_commit+":"+model.RUNTIME)==who.git_blob_oid,"identity")
    value=model.Snapshot(who,b)
    value.validate()
    return value

def decision(repo,head,r,trust,config,doc,readiness):
    require(git.GitAuthority(repo).fresh_main()==head,"upstream")
    prep.git(repo,"merge-base","--is-ancestor",doc["head"],head)
    require(auth.blob(repo,head,TRUST,256)==trust,"signer pin")
    require(not any(auth.blob(repo,head,k,store.MAX_JSON,optional=True) for k in
                    (auth.DECISION,auth.SIGNATURE)),"pending or prior decision")
    target,baseline,evidence=pinned_inputs(repo,head,r)
    data,meta=prep.candidate(repo,target.source_commit,head,target.git_blob_oid,target.sha256,
                             target.size_bytes,target.build,target.block_id)
    require(model.candidate_identity(meta,data).identity==target,"immutable candidate")
    base=snapshot(repo,head,baseline)
    require(readiness(base).matches(base),"live baseline")
    receipt=auth.blob(repo,head,auth.records.GATE_PATH,store.MAX_JSON)
    now=int(time.time())
    until=min(now+7200,r["valid_until"])
    require(now+900<until,"insufficient validity")
    body=dict(schema="TMAR_GIS_RELEASE_DECISION_V2",decision_id=secrets.token_hex(16),
        issued_at=now,expires_at=until,candidate=asdict(target),baseline=asdict(baseline),
        evidence_commit=r["evidence"],evidence_files=evidence,candidate_qa="PASS_SCOPED",
        review=r["review"],migration_receipt_commit=r["receipt"],migration_receipt_sha256=sha(receipt),
        configuration_sha256=config,operator_authorized=True,allowed=True)
    auth.migration_gate(repo,body,head,config)
    total=0
    import re
    for path,digest in evidence.items():
        require(len(path)<=240 and re.fullmatch(r"docs/orchestrator/evidence/[A-Za-z0-9._/-]+",path)
                and all(k not in ("",".","..") for k in path.split("/")),"evidence path")
        total+=len(auth.pinned_blob(repo,r["evidence"],head,path,digest,auth.MAX_EVIDENCE_BYTES-total))
    require(git.GitAuthority(repo).fresh_main()==head,"main changed")
    return encode(body)

def publish(path, data):
    require(path.parent==RESULT and not os.path.lexists(path),"output already present")
    # Exclusive name and atomic link. Interrupted temporaries are never trusted.
    import tempfile
    with tempfile.NamedTemporaryFile(dir=RESULT,delete=False) as out:
        out.write(data)
        out.flush()
        os.fchmod(out.fileno(),0o444)
        os.fsync(out.fileno())
    try: os.link(out.name,path,follow_symlinks=False)
    finally: os.unlink(out.name)
    fd=os.open(RESULT,os.O_DIRECTORY|os.O_RDONLY)
    try: os.fsync(fd)
    finally: os.close(fd)

def signed(raw,namespace):
    require(namespace in (en.PROOF,en.RELEASE),"fixed namespace")
    key=Path(os.environ["CREDENTIALS_DIRECTORY"])/"release-key"
    return subprocess.run(["/usr/bin/ssh-keygen","-Y","sign","-n",namespace,"-f",str(key),"-"],
        input=raw,capture_output=True,check=True,timeout=12,env={"PATH":"/usr/bin:/bin","LC_ALL":"C",
        "SSH_ASKPASS_REQUIRE":"never"}).stdout

def installed_proof():
    f=SERVICE/"verify-only"
    if not os.path.lexists(f): return False
    raw=read(f,4096)
    d=decode(raw)
    require(set(d)=={"schema","nonce","mandate","issued","fingerprint"}
            and d["schema"]=="TMAR_GIS_INSTALLED_KEY_TEST_V1" and model.hexid(d["nonce"],64)
            and d["mandate"]==sha(read(SERVICE/"mandate.json",4096))
            and d["fingerprint"]==en.fingerprint(read(SERVICE/"service",256))
            and type(d["issued"])==int and d["issued"]<=time.time()<d["issued"]+240,"installed test")
    sig=signed(raw,en.PROOF)
    en.verify(raw,sig,read(SERVICE/"service",256),en.PROOF)
    publish(RESULT/("proof-"+d["nonce"]),sig)
    return True

def previous_observation(repo, head, r, baseline, target):
    # A new release needs a post-deployment observation made by this service.
    path=RESULT/("observed-"+baseline.sha256+".json")
    st=path.lstat()
    require(stat.S_ISREG(st.st_mode) and st.st_uid==os.getuid() and st.st_nlink==1 and
            stat.S_IMODE(st.st_mode)==0o444 and 0<st.st_size<=4096,"live observation")
    data=path.read_bytes()
    item=decode(data,4096)
    require(item['baseline']==asdict(baseline) and item['version']==1 and item['secure'] is True
            and item['observed']<=r['requested_at'] and model.hexid(item["main"],40),"live checkpoint")
    prep.git(repo,"merge-base","--is-ancestor",item["main"],r["evidence"])
    prep.git(repo,"merge-base","--is-ancestor",r["evidence"],head)
    require(prep.line(repo,"rev-parse",item["main"]+":"+model.RUNTIME)==baseline.git_blob_oid
            and prep.line(repo,"rev-parse",r["evidence"]+":"+model.RUNTIME)==target.git_blob_oid,
            "baseline or merge")
    name="docs/orchestrator/evidence/gis-web-automatic/"+str(target.build)+".json"
    raw=auth.blob(repo,r["evidence"],name,8192)
    record=decode(raw)
    require(record==dict(schema="TMAR_GIS_DESKTOP_CHECK_V1",live_sha256=sha(data),
        observed_main=item["main"],base=baseline.sha256,target=target.sha256,source=target.source_commit,
        desktop="PASS",review="GPT_SUBSTITUTE_PASS_SCOPED",live_assets=5,routing="PASS",
        transfer="PASS",rollback="PASS",synthetic_only=True),"new review missing")
    return name,sha(raw)

def observe(repo,head,raw,trust,config):
    sig=auth.blob(repo,head,auth.SIGNATURE,auth.MAX_SIGNATURE)
    auth.verify_signature(raw,sig,trust)
    body=decode(raw)
    target=store.identity(body["candidate"])
    require(config==body["configuration_sha256"] and body["allowed"] is True,"release control")
    path=RESULT/("observed-"+target.sha256+".json")
    if os.path.lexists(path): return
    require(model.hexid(body["decision_id"],32),"decision id")
    pair=decode((RESULT/("decision-"+target.sha256+".json")).read_bytes())
    require(base64.b64decode(pair["document"],validate=True)==raw and
            base64.b64decode(pair["signature"],validate=True)==sig,"decision provenance")
    prep.git(repo,"merge-base","--is-ancestor",pair["head"],head)
    snap=snapshot(repo,head,target)
    if not health.EndpointReadiness()(snap).matches(snap): return
    require(git.GitAuthority(repo).fresh_main()==head and
            prep.line(repo,"rev-parse",head+":"+model.RUNTIME)==target.git_blob_oid,"published digest")
    publish(path,encode(dict(version=1,main=head,baseline=asdict(target),decision=sha(raw),
                            secure=True,observed=int(time.time()))))

def main():
    roles=cfg.load_config()
    cfg.configure_git_environment()
    repo=Path(cfg.SOURCE)
    require(os.getuid() not in vars(roles).values() and not os.access(repo,os.W_OK)
            and not os.access(repo/".git",os.W_OK) and not os.access(cfg.APPROVALS,os.W_OK)
            and not os.access(cfg.CODE,os.W_OK),"independent role")
    if installed_proof(): return
    trust,config,doc=mandate()
    head=prep.line(repo,"rev-parse","HEAD")
    previous=auth.blob(repo,head,auth.DECISION,store.MAX_JSON,optional=True)
    if previous is not None:
        observe(repo,head,previous,trust,config)
        return
    r=request(repo,head)
    if r is None: return
    require(model.hexid(r["target"]["sha256"],64),"release id")
    dest=RESULT/("decision-"+r["target"]["sha256"]+".json")
    if os.path.lexists(dest): return
    proof=health.EndpointReadiness()
    raw=decision(repo,head,r,trust,config,doc,proof)
    sig=signed(raw,en.RELEASE)
    auth.authorize_decision(repo,head,raw,sig,trust,config,proof)
    require(git.GitAuthority(repo).fresh_main()==head and mandate()==(trust,config,doc),"drift before publish")
    packet=encode(dict(head=head,document=base64.b64encode(raw).decode(),signature=base64.b64encode(sig).decode()))
    publish(dest,packet)
    print("GIS_WEB_SIGNED",r["target"]["build"])

if __name__=="__main__": main()
