"""Reusable independent signed release authority candidate (not installed).

The proponent can prepare Git artifacts but cannot create a release decision.
A separately provisioned public verification key and qualified migration
receipt are mandatory. This module never creates a production key or signs.
"""
from dataclasses import asdict
import base64
import binascii
import os
from pathlib import Path
import re
import subprocess
import tempfile
import time

import approval_issuer as records
import artifact_publisher as p
import endpoint_readiness as readiness
import git_authority as a
import prepare_artifact as prep
import publication_model as m
import release_config as c
import source_lifecycle as source
import verify_build338_evidence as v
import emergency_337 as emergency
import verify_build345_evidence as first

DECISION="docs/hosting/gis-runtime-artifact/production/RELEASE-DECISION.json"
SIGNATURE=DECISION+".sig"
PRINCIPAL="tmar-gis-release-authority"
NAMESPACE="tmar-gis-release-v2"
MAX_SIGNATURE=4096
MAX_EVIDENCE_FILES=32
MAX_EVIDENCE_BYTES=8*1024*1024
MAX_LIFETIME=7*86400
REF_PATTERN=re.compile(r"([0-9a-f]{40}):([0-9a-f]{32}):([0-9]{1,12})")


def validate_trust(trust):
    m.require(type(trust) is bytes and 0<len(trust)<=256,"trust anchor size")
    match=re.fullmatch(rb"tmar-gis-release-authority ssh-ed25519 ([A-Za-z0-9+/]+={0,2})\n",trust)
    m.require(match is not None,"fixed independent Ed25519 trust anchor")
    try:
        key=base64.b64decode(match[1],validate=True)
    except binascii.Error as exc:
        raise m.Stop("invalid trust anchor encoding") from exc
    m.require(len(key)==51 and key[:19]==b"\x00\x00\x00\x0bssh-ed25519\x00\x00\x00\x20",
              "invalid Ed25519 wire format")


def verify_signature(raw,signature,trust):
    m.require(type(raw) is bytes and 0<len(raw)<=p.MAX_JSON and
              type(signature) is bytes and 0<len(signature)<=MAX_SIGNATURE,
              "signed decision bounds")
    validate_trust(trust)
    with tempfile.TemporaryDirectory(prefix="tmar-gis-signature-") as temp:
        root=Path(temp)
        allowed=root/"allowed_signers"
        sig=root/"decision.sig"
        allowed.write_bytes(trust)
        sig.write_bytes(signature)
        result=subprocess.run(
            ["/usr/bin/ssh-keygen","-Y","verify","-f",str(allowed),
             "-I",PRINCIPAL,"-n",NAMESPACE,"-s",str(sig)],
            input=raw,stdout=subprocess.PIPE,stderr=subprocess.PIPE,
            check=False,timeout=10)
        m.require(result.returncode==0,"independent decision signature rejected")


def live_time(issued,expires,now):
    m.require(type(issued) is int and type(expires) is int and
              0<issued<=now<expires and 0<expires-issued<=MAX_LIFETIME,
              "decision not currently valid")


def blob(repo,ref,path,limit,optional=False):
    m.require(m.hexid(ref,40),"immutable Git reference required")
    entry=v.git("ls-tree","-z",ref,"--",path,checkout=repo)
    if optional and entry==b"":
        return None
    match=re.fullmatch(rb"100644 blob ([0-9a-f]{40})\t"+re.escape(path.encode("ascii"))+rb"\x00",entry)
    m.require(match is not None,"missing or nonregular evidence entry")
    oid=match[1].decode("ascii")
    m.require(0<int(v.git("cat-file","-s",oid,checkout=repo))<=limit,
              "Git evidence bounds")
    data=v.git("cat-file","blob",oid,checkout=repo)
    m.require(0<len(data)<=limit,"Git evidence size")
    return data


def pinned_blob(repo,ref,head,path,digest,limit):
    m.require(m.hexid(digest,64),"evidence digest")
    v.git("merge-base","--is-ancestor",ref,head,checkout=repo)
    data=blob(repo,ref,path,limit)
    m.require(m.sha(data)==digest and blob(repo,head,path,limit)==data,
              "immutable evidence missing or changed")
    return data


def migration_gate(repo,decision,head,qualified_digest):
    gate_bytes=pinned_blob(repo,decision["migration_receipt_commit"],head,
                           records.GATE_PATH,decision["migration_receipt_sha256"],p.MAX_JSON)
    gate=p.decoded(gate_bytes)
    m.require(type(gate) is dict and set(gate)=={
        "schema","baseline","migration","parity_http_https","rollback","isolation",
        "gis_only_scope","production_channel","infrastructure_review","configuration_sha256"},
        "migration receipt fields")
    m.require(gate["schema"]=="TMAR_GIS_MIGRATION_337_RECEIPT_V1" and
              p.identity(gate["baseline"])==records.BASELINE and
              all(gate[k]=="PASS" for k in ("migration","parity_http_https","rollback",
                                           "isolation","gis_only_scope","production_channel")) and
              gate["infrastructure_review"] in ("EXTERNAL_PASS","GPT_SUBSTITUTE_PASS_SCOPED") and
              m.hexid(qualified_digest,64) and
              gate["configuration_sha256"]==qualified_digest==
              decision["configuration_sha256"],"qualified migration/configuration required")
    return gate


def authorize_decision(repo,head,raw,signature,trust,qualified_digest,prove,now=None):
    """Verify the signed decision, Git byte identities, evidence and readiness.

    The signature is the independent human/reviewer authorization. Machine
    verification of generic evidence digests is not a semantic QA review.
    """
    verify_signature(raw,signature,trust)
    decision=p.decoded(raw)
    m.require(type(decision) is dict and set(decision)=={
        "schema","decision_id","issued_at","expires_at","candidate","baseline",
        "evidence_commit","evidence_files","candidate_qa","review",
        "migration_receipt_commit","migration_receipt_sha256","configuration_sha256",
        "operator_authorized","allowed"},"signed decision fields")
    m.require(decision["schema"]=="TMAR_GIS_RELEASE_DECISION_V2" and
              m.hexid(decision["decision_id"],32) and m.hexid(head,40) and
              decision["operator_authorized"] is True and decision["allowed"] is True and
              decision["candidate_qa"]=="PASS_SCOPED" and
              decision["review"] in ("EXTERNAL_PASS","GPT_SUBSTITUTE_PASS_SCOPED") and
              m.hexid(decision["evidence_commit"],40) and
              m.hexid(decision["migration_receipt_commit"],40),"decision gate")
    live_time(decision["issued_at"],decision["expires_at"],
              int(time.time()) if now is None else now)
    target=p.identity(decision["candidate"])
    baseline=p.identity(decision["baseline"])
    m.require(target.build>baseline.build>=337 and target.sha256!=baseline.sha256,
              "release progression")
    m.require(baseline.build==337 or baseline.build>=first.FIRST.build,
              "superseded or development build cannot be a release baseline")
    first_receipt=None
    if baseline.build==337:
        first.require_identity(target,baseline,decision)
    m.require(v.git("rev-parse","HEAD",checkout=repo).decode().strip()==head and
              v.git("rev-parse","refs/remotes/origin/main",checkout=repo).decode().strip()==head,
              "source cache stale")
    gate=migration_gate(repo,decision,head,qualified_digest)
    evidence=decision["evidence_files"]
    # The first decision has already matched the exact cumulative file set.
    # Keep the existing, smaller bound for all subsequent release decisions.
    limit=len(first.REQUIRED_SIGNED_FILES) if baseline.build==337 else MAX_EVIDENCE_FILES
    m.require(type(evidence) is dict and 0<len(evidence)<=limit,
              "evidence file set")
    total=0
    for path,digest in evidence.items():
        m.require(type(path) is str and len(path)<=240 and
                  re.fullmatch(r"docs/orchestrator/evidence/[A-Za-z0-9._/-]+",path) is not None and
                  all(x not in ("",".","..") for x in path.split("/")),
                  "invalid evidence path")
        data=pinned_blob(repo,decision["evidence_commit"],head,path,digest,
                         MAX_EVIDENCE_BYTES-total)
        total+=len(data)
    # Only the reviewed 345 can follow the migrated 337. Earlier build
    # receipts remain part of the proof chain, never independent grants.
    if baseline.build==337:
        first_receipt=first.verify(repo,head)
        m.require(first_receipt["observed_main"]==head and
                  first_receipt["candidate"]==asdict(target) and
                  first_receipt["baseline"]==asdict(first.BASELINE) and
                  first_receipt["emergency"]==asdict(first.EMERGENCY) and
                  baseline in (first.BASELINE,first.EMERGENCY) and
                  first_receipt["evidence_commit"]==decision["evidence_commit"] and
                  first_receipt["release_authorized"] is False,
                  "Build345 evidence identity or HEAD drift")
    data,manifest=prep.candidate(repo,target.source_commit,head,target.git_blob_oid,
                                  target.sha256,target.size_bytes,target.build,target.block_id)
    m.require(m.candidate_identity(manifest,data).identity==target,"candidate identity")
    # The rescue branch is never a main ancestor. Bind its exact bytes
    # to the original ancestor and the independently checked offline recipe.
    source_baseline = first.BASELINE if baseline == first.EMERGENCY else baseline
    v.git("merge-base","--is-ancestor",source_baseline.source_commit,head,checkout=repo)
    entry=("100644 blob "+source_baseline.git_blob_oid+"\t"+m.RUNTIME+"\x00").encode()
    m.require(v.git("ls-tree","-z",source_baseline.source_commit,"--",m.RUNTIME,checkout=repo)==entry,
              "baseline Git identity")
    m.require(int(v.git("cat-file","-s",source_baseline.git_blob_oid,checkout=repo))==
              source_baseline.size_bytes,"baseline Git size")
    snap=m.Snapshot(source_baseline,v.git("cat-file","blob",source_baseline.git_blob_oid,checkout=repo))
    snap.validate()
    if baseline == first.EMERGENCY:
        snap = emergency.reconstruct(snap)
    m.require(snap.identity == baseline, "signed baseline identity mismatch")
    proof=prove(snap)
    m.require(type(proof) is m.EndpointProof and proof.matches(snap),"baseline readiness")
    evidence_record={
        "schema":"TMAR_GIS_SIGNED_AUTHORITY_EVIDENCE_V2","observed_main":head,
        "decision":decision,"decision_sha256":m.sha(raw),
        "signature_sha256":m.sha(signature),"trust_sha256":m.sha(trust),
        "migration_receipt":gate,"baseline_readiness":asdict(proof)}
    if first_receipt is not None:
        evidence_record["first_release_observation"]=first_receipt
    evidence_bytes=p.encoded(evidence_record)
    ref=f'{head}:{decision["decision_id"]}:{decision["expires_at"]}'
    approval=m.Approval(target,baseline,decision["candidate_qa"],decision["review"],
                        ref,m.sha(evidence_bytes),True)
    return approval,evidence_bytes


class BoundApprovalReader:
    """Accept only current-HEAD, unexpired records from the protected issuer.

    A change/removal of the signed decision on main invalidates old records.
    The existing publisher independently checks candidate and baseline.
    """
    def __init__(self,reader,fresh_main,clock=time.time):
        self.reader=reader
        self.fresh_main=fresh_main
        self.clock=clock
    def __call__(self):
        approval=self.reader()
        m.require(type(approval) is m.Approval and type(approval.evidence_ref) is str,
                  "bound approval required")
        match=REF_PATTERN.fullmatch(approval.evidence_ref)
        m.require(match is not None and int(self.clock())<int(match[3]),
                  "approval expired or unbound")
        m.require(self.fresh_main()==match[1],"approval HEAD no longer current")
        return approval


def issue():
    roles=c.load_config()
    m.require(os.geteuid()==roles.issuer_uid,"independent authority UID required")
    c.configure_git_environment()
    source.sync()
    with c.protected_directory(c.CODE,0,(0o755,0o750)) as fd:
        trust=c.read_record(fd,c.TRUST_SIGNERS,0,(0o444,0o644),limit=256)
        qualified=c.read_record(fd,c.QUALIFIED_CONFIG,0,(0o444,0o644),limit=65)
    m.require(re.fullmatch(rb"[0-9a-f]{64}\n",qualified) is not None,
              "qualified configuration receipt missing")
    with c.protected_directory(c.SOURCE,roles.issuer_uid,(0o755,)):
        with c.protected_directory(c.APPROVALS,roles.issuer_uid,(0o2750,)) as out:
            with records.issuer_lock(out):
                observer=a.GitAuthority(c.SOURCE)
                head=observer.fresh_main()
                raw=blob(c.SOURCE,head,DECISION,p.MAX_JSON,optional=True)
                signature=blob(c.SOURCE,head,SIGNATURE,MAX_SIGNATURE,optional=True)
                if raw is None and signature is None:
                    return "NO_SIGNED_DECISION"
                approval,evidence=authorize_decision(c.SOURCE,head,raw,signature,trust,
                    qualified.decode("ascii").strip(),readiness.EndpointReadiness())
                m.require(observer.fresh_main()==head and
                          int(time.time())<int(REF_PATTERN.fullmatch(approval.evidence_ref)[3]),
                          "HEAD or approval expired before emission")
                encoded=p.encoded(asdict(approval))
                try:
                    previous=p.read_owned_record(out,p.APPROVAL,roles.issuer_uid,(0o640,),p.MAX_JSON)
                    prior_evidence=p.read_owned_record(out,p.EVIDENCE,roles.issuer_uid,(0o640,),m.MAX_BYTES)
                except FileNotFoundError:
                    previous=prior_evidence=None
                if previous==encoded and prior_evidence==evidence:
                    return "AUTHORITY_RECORDS_CURRENT"
                records.write_pair(out,encoded,evidence,
                                   candidate=approval.identity,baseline=approval.baseline)
    return "AUTHORITY_RECORDS_ISSUED"


if __name__=="__main__":
    import sys
    m.require(len(sys.argv)==1,"fixed authority entrypoint")
    print(issue())
