"""Read-only semantic verification of the superseding first release, Build339.

Historical Build338 evidence is consumed only as historical evidence and only
after verifying the exact 337 -> 338 -> 339 byte transformation. Never emits
an approval, migration receipt, signature, or production authorization.
"""
from dataclasses import asdict
from pathlib import Path

import approval_issuer as historical_issuer
import artifact_publisher as p
import git_authority as a
import prepare_artifact as prep
import publication_model as m
import verify_build338_evidence as old

SOURCE = "c6294bad03619dbd0a669bbea17b5aae48a583ab"
BLOB = "1fb4fb96af8e3dc706c98a273129e1773e2a22b5"
SHA = "305d1e9939aec320413a36f03baefdacff308d0793db15f89adf20a426ba0608"
SIZE = 11562742
EVIDENCE_COMMIT = "21884f2ea410f2577b28e2ae6c3d6b5c3d61b208"
PREFIX = "docs/orchestrator/evidence/2026-12-11-build339-rec-consent/"
FIRST = m.Identity(SOURCE,BLOB,SHA,SIZE,339,"GPS-REC-HUD-A")
BASELINE = historical_issuer.BASELINE
EXPERIMENT_SHA = "0f987dbf8a03c4835c5e3b347b9656333c4400347ec7c70653070acb786d90ef"
HISTORICAL_EVIDENCE_COMMIT = "de700aec286c96ac50c10f8ffaf5612f73a3e257"
PREVIOUS_DELTA_SHA = "5ee8058b3cda7be5fd039583fdffc9a98a9376b3f861f4f040353de77234bb0e"
PINNED = {
    "COMPOSITION.json":"b1e70f070e7e50137dd706e60bcef3bbc5761e6f9c342578858b14c0d37db755",
    "DELTA.json":"cd040884667649f9746e6cf6ee14fe9e60a62172495c8076611d8c17060109fe",
    "QA-RESULTS.json":"613ada4d1216de5a02fc6ad51bac188697e3b7a2ac2d8db93b352d7d1d59de5f",
    "REVIEW.md":"d3ba74b3c5295b97bdc00476af849a08815b0abf0ea0ebfc919edf5ce95edecf",
    "REPORT.md":"a4ab1a293ef44fb644993b6db5903fda5d72acc3aecf13d7aad9bf2105893570",
    "FILES.json":"01a87b3b6235cac68bcbd7fd1b27a620b374326757fcca109a2e14b7fe141027",
}
REQUIRED_SIGNED_FILES = {PREFIX+name:digest for name,digest in PINNED.items()}
MAX_PIN_BYTES = 8*1024*1024


def require_identity(target,baseline,decision):
    """The first release gate is deliberately pinned, not build-number only."""
    m.require(type(target) is m.Identity and type(baseline) is m.Identity,
              "release identity types")
    m.require(baseline==BASELINE and target==FIRST,
              "first release must be exact Build339 over migrated Build337")
    m.require(type(decision) is dict and
              decision.get("evidence_commit")==EVIDENCE_COMMIT and
              type(decision.get("evidence_files")) is dict and
              all(decision["evidence_files"].get(k)==v
                  for k,v in REQUIRED_SIGNED_FILES.items()),
              "signed Build339 evidence pins missing or changed")


def bounded_blob(repo,ref,path,limit):
    m.require(m.hexid(ref,40) and type(path) is str and type(limit) is int
              and 0<limit<=m.MAX_BYTES,"bounded Git entry")
    entry=old.git("ls-tree","-z",ref,"--",path,checkout=repo)
    pieces=entry.split(b"\t",1)
    m.require(len(pieces)==2 and pieces[1]==path.encode("utf-8")+b"\0",
              "Git path mismatch")
    fields=pieces[0].split(b" ")
    m.require(len(fields)==3 and fields[:2]==[b"100644",b"blob"] and
              m.hexid(fields[2].decode("ascii"),40),"nonregular Git entry")
    oid=fields[2].decode("ascii")
    size=int(old.git("cat-file","-s",oid,checkout=repo))
    m.require(0<size<=limit,"Git evidence exceeds bound")
    data=old.git("cat-file","blob",oid,checkout=repo)
    m.require(len(data)==size,"Git blob changed")
    return oid,data


def pinned(repo,ref,head,path,digest):
    _,data=bounded_blob(repo,ref,path,MAX_PIN_BYTES)
    _,current=bounded_blob(repo,head,path,MAX_PIN_BYTES)
    m.require(m.sha(data)==digest and current==data,"historical evidence changed: "+path)
    return data


def runtime_at(repo,identity,head):
    identity.validate()
    old.git("merge-base","--is-ancestor",identity.source_commit,head,checkout=repo)
    oid,data=bounded_blob(repo,identity.source_commit,m.RUNTIME,identity.size_bytes)
    m.require(oid==identity.git_blob_oid,"runtime Git identity")
    m.Snapshot(identity,data).validate()
    return data


def reverse(text,delta,count):
    m.require(type(delta) is list and len(delta)==count,"delta count")
    for change in reversed(delta):
        m.require(type(change) is dict and set(change)=={"before","after"} and
                  all(type(change[k]) is str and bool(change[k]) for k in change) and
                  change["before"]!=change["after"] and text.count(change["after"])==1,
                  "delta must be exact and unique")
        text=text.replace(change["after"],change["before"],1)
    return text


def verify_bytes(files,previous_files,previous_delta,base_data,old_data,new_data):
    """Semantic checks on exact pinned bytes, not a new browser test."""
    m.require(set(files)==set(PINNED),"Build339 evidence set")
    for name,digest in PINNED.items():
        m.require(type(files[name]) is bytes and m.sha(files[name])==digest,
                  "Build339 evidence digest: "+name)
    historical=old.verify_bytes(previous_files)
    m.require(m.sha(previous_delta)==PREVIOUS_DELTA_SHA,"historical delta digest")
    m.Snapshot(BASELINE,base_data).validate()
    historical_identity=m.Identity(old.SOURCE,old.BLOB,old.SHA,old.SIZE,338,"GPS-REC-HUD-A")
    m.Snapshot(historical_identity,old_data).validate()
    m.Snapshot(FIRST,new_data).validate()
    delta=p.decoded(files["DELTA.json"])
    prior=p.decoded(previous_delta)
    comp=p.decoded(files["COMPOSITION.json"])
    qa=p.decoded(files["QA-RESULTS.json"])
    inv=p.decoded(files["FILES.json"])
    m.require(type(delta) is list and len(delta)==3 and
              delta[0]["before"].count("   enableCompassForRecorder();\n")==1 and
              delta[0]["before"].replace("   enableCompassForRecorder();\n","",1)==delta[0]["after"] and
              delta[0]["before"].startswith("function open(recenter=false){") and
              delta[1]=={"before":"const APP_BUILD_NUM = 338;",
                         "after":"const APP_BUILD_NUM = 339;"} and
              delta[2]["before"].startswith("const APP_BUILD_DETAIL = ") and
              delta[2]["after"].startswith("const APP_BUILD_DETAIL = "),
              "only qualified compass removal and metadata allowed")
    final=new_data.decode("utf-8")
    experiment=reverse(final,delta[1:],2).encode("utf-8")
    m.require(m.sha(experiment)==EXPERIMENT_SHA,"qualified experimental identity")
    original=reverse(final,delta,3)
    m.require(original.encode("utf-8")==old_data and
              reverse(original,prior,25).encode("utf-8")==base_data,
              "cumulative runtime delta mismatch")
    m.require(comp["schema"]=="TMAR_GIS_RELEASE_COMPOSITION_V1" and
              comp["build"]==339 and comp["previousBuild"]==338 and
              comp["block"]==FIRST.block_id and
              comp["candidateSha256"]==SHA and comp["candidateBytes"]==SIZE and
              comp["baseSha256"]==old.SHA and comp["baseBytes"]==old.SIZE and
              comp["liveBaselineSha256"]==BASELINE.sha256 and
              comp["liveBaselineBytes"]==BASELINE.size_bytes and
              comp["qualifiedCompassSha256"]==EXPERIMENT_SHA and
              comp["priorReplacementCount"]==25 and comp["deltaReplacementCount"]==3 and
              comp["fullReverseExact"] is True and comp["metadataReverseExact"] is True and
              comp["inlineSyntaxPass"]==2 and comp["releaseAuthorized"] is False and
              all(qa.get(k)==v for k,v in comp.items()),"composition receipt mismatch")
    # The 15 executed cases and their exact receipts are pinned. Check the
    # semantic sensor observations as well as the aggregate PASS.
    expected = {
        "desktop boot passive":(0,0,0,0,0),
        "desktop opening passive":(0,0,0,0,0),
        "desktop settings passive":(0,0,0,0,0),
        "desktop explicit compass":(0,0,1,0,2),
        "desktop minimize releases idle compass":(0,0,1,0,0),
        "desktop reopen passive":(0,0,1,0,0),
        "non-GIS opening passive":(0,0,1,0,0),
        "mobile boot passive":(0,0,0,0,0),
        "mobile opening passive":(0,0,0,0,0),
        "mobile settings passive":(0,0,0,0,0),
        "mobile orientation before Start passive":(0,0,0,0,0),
        "mobile explicit Start":(1,0,1,1,2),
        "mobile pause stops GPS with permitted compass available":(1,0,1,0,2),
        "mobile minimize paused releases compass":(1,0,1,0,0),
        "mobile reopen remains passive":(1,0,1,0,0),
    }
    keys=("watches","gets","permissions","active","orientation")
    cases=qa["scenarios"]
    m.require(qa["status"]=="PASS" and qa["passed"]==qa["total"]==15 and
              type(cases) is list and len(cases)==15 and
              not qa["exceptions"] and not qa["consoleErrors"] and
              not qa["interceptErrors"] and qa["blockedSecondary"]==0,
              "Build339 browser receipt")
    m.require([r["name"] for r in cases]==list(expected),"browser case set")
    for case in cases:
        values=dict(zip(keys,expected[case["name"]]))
        m.require(case["pass"] is True and case["actual"]==case["expected"]==values,
                  "browser sensor observation: "+case["name"])
    m.require(inv["runtime_source"]==SOURCE and inv["runtime_blob"]==BLOB and
              inv["runtime_sha256"]==SHA and inv["runtime_bytes"]==SIZE and
              inv["build"]==339 and inv["qa"]["passed"]==inv["qa"]["total"]==15 and
              inv["qa"]["run_count"]==1 and inv["review"]=="GPT_SUBSTITUTE_PASS_SCOPED" and
              inv["production_mutations"] is False and inv["release_authorized"] is False,
              "review/evidence inventory receipt")
    manifest_files={x["path"]:x["sha256"] for x in inv["files"]}
    for name in ("COMPOSITION.json","DELTA.json","QA-RESULTS.json"):
        m.require(manifest_files[name]==PINNED[name],"inventory digest mismatch")
    m.require(b"REVIEW_GPT_SOSTITUTIVA_PASS_SCOPED" in files["REVIEW.md"] and
              SOURCE.encode() in files["REVIEW.md"] and SHA.encode() in files["REVIEW.md"],
              "pinned review identity")
    return {
        "schema":"TMAR_GIS_BUILD339_EVIDENCE_OBSERVATION_V1",
        "candidate":asdict(FIRST),"baseline":asdict(BASELINE),
        "evidence_commit":EVIDENCE_COMMIT,
        "pinned_evidence":dict(PINNED),
        "historical_338":historical,
        "historical_338_full_evidence_commit":HISTORICAL_EVIDENCE_COMMIT,
        "cumulative_reverse_exact":True,
        "delta_browser_cases_verified":15,"inline_syntax_receipt":2,
        "review_receipt":"GPT_SUBSTITUTE_PASS_SCOPED",
        "external_review":"PENDING_POST_HOC",
        "scope":"PINNED_EXISTING_EVIDENCE_VERIFICATION_ONLY",
        "release_authorized":False,
    }


def verify_history(repo,head,data):
    """Validate pinned history only. Caller separately binds the current main runtime."""
    m.require(HISTORICAL_EVIDENCE_COMMIT.startswith(old.EVIDENCE_COMMIT),
              "historical evidence identity mismatch")
    for ref in (EVIDENCE_COMMIT,HISTORICAL_EVIDENCE_COMMIT):
        old.git("merge-base","--is-ancestor",ref,head,checkout=repo)
    old_data=runtime_at(repo,m.Identity(old.SOURCE,old.BLOB,old.SHA,old.SIZE,338,
                                      FIRST.block_id),head)
    base_data=runtime_at(repo,BASELINE,head)
    previous_files={name:pinned(repo,HISTORICAL_EVIDENCE_COMMIT,head,old.PREFIX+name,digest)
                    for name,digest in old.PINNED.items()}
    previous_delta=pinned(repo,HISTORICAL_EVIDENCE_COMMIT,head,old.PREFIX+"FINAL-DELTA.json",
                          PREVIOUS_DELTA_SHA)
    files={name:pinned(repo,EVIDENCE_COMMIT,head,PREFIX+name,digest)
           for name,digest in PINNED.items()}
    return verify_bytes(files,previous_files,previous_delta,base_data,old_data,data)


def verify(checkout,head):
    repo=Path(checkout).resolve(strict=True)
    authority=a.GitAuthority(repo)
    m.require(m.hexid(head,40) and authority.fresh_main()==head and
              old.git("rev-parse","HEAD",checkout=repo).decode().strip()==head and
              old.git("rev-parse","refs/remotes/origin/main",checkout=repo).decode().strip()==head,
              "source cache stale")
    # Check current main's exact runtime identity and immutable source.
    data,manifest=prep.candidate(repo,SOURCE,head,BLOB,SHA,SIZE,339,FIRST.block_id)
    m.require(m.candidate_identity(manifest,data).identity==FIRST,"candidate identity")
    result=verify_history(repo,head,data)
    m.require(authority.fresh_main()==head,"HEAD drift")
    result["observed_main"]=head
    return result
