"""Read-only verification of the published Build338 candidate evidence.

Does not issue approval, sign records, modify Git, perform QA or deploy.
This is a version-specific evidence verifier, not a generic approval policy.
It must run on the independently controlled canonical checkout.
"""
import hashlib
import json
from pathlib import Path
import subprocess

import artifact_publisher as p
import publication_model as m
import git_authority as a

def checkout_root(checkout):
    """The deployed service supplies its trusted source explicitly."""
    if checkout is None:
        here = Path(__file__).resolve().parent
        m.require(here.parts[-3:] == ("docs", "hosting", "gis-runtime-artifact"),
                  "explicit canonical checkout required outside the repository")
        checkout = here.parents[2]
    return Path(checkout).resolve(strict=True)



EVIDENCE_COMMIT = "de700aec286c96ac50c10f8ffaf5612f73a3e"
SOURCE = "233ac011228d39ec6dfe1bf68bc461d5920d8ce8"
BLOB = "a67f7f688f66fb585745c20ed01c4b02ac9acbe4"
SHA = "ed5878f9d37eecc4aa4309bc7fed51609904e5636558a3da838ba0c9f39cb9d0"
SIZE = 11562774
BASE_SHA = "40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960"
PREFIX = "docs/orchestrator/evidence/2026-12-10-build338-rec-zoom-release/"
PINNED = {
    "MANIFEST.json":"0ee8132d35ce6cb8e061e8f5a292bf3224cd7d797ac79f8ced189cc6c8cafee8",
    "REVIEW.md":"81895ebdbf46f93552e15d52f2c57a24e4a82281862c637ec61e3421ac9c5787",
    "REMOTE-REVIEW-RECEIPT.json":"ce8b9f3adf50461c2017032abaf46dddc779f4a3ee0f895cb8ee53f244f6c291",
    "BUILD-RECEIPT.json":"7e421440584c6c6a2ba51aecf660148b915ce9fa7f884c936863ee6d259b606e",
    "HUD-RESULTS.json":"c695278d9080abc758c76a47842923c0246a9f713f955119a81f567c3d09752a",
    "HUD-FINISH-RESULTS.json":"e891e0aaa97b6484b7ae027dd1504e37db3b2d939399f2abebfda846e23936ce",
    "ZOOM-R2-RESULTS.json":"f64912390f970998e67231e3cc928bd7d5fd0887dd6cfebd216740d3dafd75b7",
    "ZOOM-R2-SUPPLEMENT-RESULTS.json":"714466e132479ea7004b0893ad30bd190cb07e08f3f47315598d14bea6c2f1c1",
    "ZOOM-R2-REGRESSION-QUALIFIED-RESULTS.json":"6d499319d07761832fb7d2d0be700fa52f4c262c228b0459c0a8114c7797d8ab",
    "ZOOM-R2-GESTURE-QUALIFIED-RESULTS.json":"65a6f3a3ab28c619d8ac6a16b6b1f0cdf6b9022211f491065b21636b22d0d88e",
}
HUD = {"HUD-RESULTS.json":26, "HUD-FINISH-RESULTS.json":8}
ZOOM = {
    "ZOOM-R2-RESULTS.json":4,
    "ZOOM-R2-SUPPLEMENT-RESULTS.json":7,
    "ZOOM-R2-REGRESSION-QUALIFIED-RESULTS.json":7,
    "ZOOM-R2-GESTURE-QUALIFIED-RESULTS.json":6,
}


def verify_bytes(files):
    m.require(set(files)==set(PINNED),"evidence file set")
    for name,digest in PINNED.items():
        m.require(type(files[name]) is bytes and m.sha(files[name])==digest,
                  "pinned evidence changed: "+name)
    j={name:p.decoded(data) for name,data in files.items() if name.endswith(".json")}
    manifest=j["MANIFEST.json"]
    m.require(manifest["releaseCandidateSha256"]==SHA and
              manifest["releaseCandidateBytes"]==SIZE and
              manifest["baseSha256"]==BASE_SHA and manifest["build"]==338 and
              manifest["block"]=="GPS-REC-HUD-A" and
              manifest["status"]=="CANDIDATE_NOT_DEPLOYED","candidate manifest")
    qa=manifest["finalQa"]
    m.require(qa["all"]=="PASS" and qa["hud"]==26 and qa["finish"]==8 and
              qa["zoomSuites"]==4 and qa["syntaxInline"]==2,"candidate QA summary")
    review=j["REMOTE-REVIEW-RECEIPT.json"]
    m.require(review["status"]=="PASS" and review["sourceHead"]==SOURCE and
              review["sha256"]==SHA and review["bytes"]==SIZE and
              review["reverseBaseSha256"]==BASE_SHA,"remote review receipt")
    for name,count in HUD.items():
        r=j[name]
        m.require(r["status"]=="PASS" and r["sha256"]==SHA and
                  r["passed"]==r["total"]==count and len(r["tests"])==count and
                  all(case.get("pass") is True for case in r["tests"]) and
                  not r["exceptions"] and not r["consoleErrors"] and
                  not r["interceptErrors"],"HUD evidence: "+name)
    for name,count in ZOOM.items():
        r=j[name]
        m.require(r["status"]=="PASS" and r["sha256"]==SHA and
                  r["gpsCalls"]==0 and not r["interceptErrors"] and
                  not r["exceptions"] and len(r["cases"])==count,
                  "zoom evidence: "+name)
    for name in set(HUD)|set(ZOOM)|{"BUILD-RECEIPT.json"}:
        m.require(manifest["finalArtifactHashes"][name]==PINNED[name],
                  "manifest evidence cross-check: "+name)
    return {
        "schema":"TMAR_GIS_EVIDENCE_OBSERVATION_V1",
        "source_commit":SOURCE,"evidence_commit":EVIDENCE_COMMIT,
        "git_blob_oid":BLOB,"sha256":SHA,"size_bytes":SIZE,
        "build":338,"block_id":"GPS-REC-HUD-A",
        "hud_cases_verified":26,"finalization_cases_verified":8,
        "zoom_suite_receipts_verified":4,"inline_syntax_receipt":2,
        "review_receipt":"GPT_SUBSTITUTE_PASS_SCOPED",
        "external_review":"PENDING_POST_HOC",
        "scope":"PINNED_EXISTING_EVIDENCE_VERIFICATION_ONLY",
        "release_authorized":False,
        "pinned_evidence":dict(PINNED),
    }


def git(*args, checkout=None):
    checkout=checkout_root(checkout)
    return subprocess.check_output(
        ["git","-C",str(checkout),*args],stdin=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,timeout=30)


def verify(checkout=None):
    checkout=checkout_root(checkout)
    authority=a.GitAuthority(checkout)
    def local_git(*args):
        return git(*args,checkout=checkout)
    head=authority.fresh_main()
    m.require(local_git("rev-parse","HEAD").decode().strip()==head and
              local_git("rev-parse","refs/remotes/origin/main").decode().strip()==head,
              "local source is stale")
    local_git("merge-base","--is-ancestor",EVIDENCE_COMMIT,head)
    local_git("merge-base","--is-ancestor",SOURCE,head)
    entry=("100644 blob "+BLOB+"\t"+m.RUNTIME+"\0").encode()
    for ref in (SOURCE,head):
        m.require(local_git("ls-tree","-z",ref,"--",m.RUNTIME)==entry,
                  "runtime blob mismatch")
    data=local_git("cat-file","blob",BLOB)
    m.require(len(data)==SIZE and hashlib.sha256(data).hexdigest()==SHA,"runtime identity")
    files={}
    for name in PINNED:
        path=PREFIX+name
        pinned=local_git("show",EVIDENCE_COMMIT+":"+path)
        current=local_git("show",head+":"+path)
        m.require(pinned==current,"historical evidence changed: "+name)
        files[name]=pinned
    result=verify_bytes(files)
    m.require(authority.fresh_main()==head,"HEAD drift")
    result["observed_main"]=head
    return result


if __name__=="__main__":
    print(json.dumps(verify(),sort_keys=True))
