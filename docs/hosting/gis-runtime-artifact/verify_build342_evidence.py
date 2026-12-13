"""Verify the exact 342 first release and the prior review chain, read-only.

The input consists of immutable, scoped observations. No administrative
action, migration, installation or release is authorized by this verifier.
"""
from dataclasses import asdict
from pathlib import Path

import artifact_publisher as p
import git_authority as a
import prepare_artifact as prep
import publication_model as m
import verify_build339_evidence as history
import verify_build341_evidence as prior

BASELINE = prior.BASELINE
PARENT = "35ba7f6e4f005e27b10d45d9fbd2a3d451bfcc65"
BEFORE = "43f5b907d161b7e73f5e0a97bb1b991ce452c619"
SOURCE = "fdf93c76bbeaf5985129b2d7b700e3cc34a910e4"
MERGE = "fda5c765e6bd262914053a903eb5afb276404697"
BLOB = "93ab862450a13121e45a95a78fe1b1e0a8985092"
SHA = "1b32bba39dad5ab5a1b25bda4076c0a14c845d417edaca6dbc71128f065f2be9"
SIZE = 11570852
FIRST = m.Identity(SOURCE, BLOB, SHA, SIZE, 342, "GIS-V2-PROFILE-WRITER-A")
EVIDENCE_COMMIT = "32be66e55a1412718081e9b5a6b1f991491e5351"
WRITER = "docs/orchestrator/evidence/2026-12-12-gis-v2-writer-342/"
MAIN = "docs/orchestrator/evidence/2026-12-13-gis-v2-main-342/"
PINNED = {
    WRITER + "REPORT.md": "a2f737c7a8a2f5cb6c35d3156cea011405a18eb4fd0ac37726da5a98a1539149",
    WRITER + "REVIEW.md": "c1a7d99c703d4d9680a1d07d4cd506d90bf8332e92ce4a06cd243e082950dcb2",
    WRITER + "attempts.json": "467926ca83f97779968be157f0f3daae5c12071b127423030d8ae2d617cb84b3",
    WRITER + "edge-mac.json": "5fa28e3bc3cae68d6c91fb09a443d35c4a8cfceea4ea553769c5d90bda5cef6e",
    WRITER + "edge-win.json": "fec925ed62573fbe9d43cbd8a8c226e55a4c1957976e3e854222f6f2c386ccb0",
    WRITER + "provenance.json": "fb2a8d980366eba40b9c60f576a21a86dfa293fb0b85844f079835e10454e0f5",
    WRITER + "tls-mac.json": "1c396e4b7c5ed1c54efa877d5222b40cae7060e903d9a40f40390b033a26aa42",
    WRITER + "webkit-mac.json": "05f093e2cc8824d9d6acadff5ae636b99d5970649714c12d9768da4ca0e85328",
    MAIN + "REPORT.md": "5ec9a10d8585fc653c7380eb3bdb4f5dbfe88076c1a7183e05558890ae9b670a",
    MAIN + "integration.json": "5ab3cced698acddd1f1dbe32bc34ca9d9fe8de767a91730f8a7fdf463c0f9552",
    MAIN + "publisher-mac.json": "97257054c20aaaa6b733af4a0702e28c566fedae70b9b69b553892a7f5a546a7",
}
REQUIRED_SIGNED_FILES = {**prior.REQUIRED_SIGNED_FILES, **PINNED}

# Zero-based line in 341, number replaced, number inserted in 342.
SPANS = (
    (13858, 0, 27), (13860, 1, 14), (18565, 0, 8), (27178, 0, 77), (27181, 2, 2),
    (27184, 1, 1), (29612, 0, 1), (29720, 1, 1), (30056, 2, 3), (30144, 0, 1),
    (30146, 1, 1), (30161, 0, 1), (30163, 1, 1), (37112, 2, 2), (53070, 0, 1),
    (53101, 1, 1), (65040, 2, 2), (65119, 1, 1), (67459, 1, 1), (67461, 1, 1),
    (69181, 1, 1), (69244, 1, 1), (69310, 2, 2), (69376, 1, 1), (69675, 1, 1),
    (71312, 0, 1), (77964, 1, 1), (77994, 1, 1), (78598, 1, 1), (78637, 1, 1),
    (80296, 1, 1), (80333, 1, 1), (82831, 1, 1), (91798, 1, 1), (105004, 1, 1),
    (106869, 2, 2), (107195, 1, 1), (109747, 2, 2), (111862, 2, 1),
)


def require_identity(target, baseline, decision):
    m.require(type(target) is m.Identity and type(baseline) is m.Identity,
              "release identity types")
    target.validate()
    baseline.validate()
    m.require(baseline == BASELINE and target == FIRST,
              "first release must be exact Build342 over migrated Build337")
    m.require(type(decision) is dict and decision.get("evidence_commit") == EVIDENCE_COMMIT
              and type(decision.get("evidence_files")) is dict
              and decision["evidence_files"] == REQUIRED_SIGNED_FILES,
              "signed Build342 evidence pins missing or changed")


def verify_delta(previous, current):
    m.Snapshot(prior.FIRST, previous).validate()
    m.Snapshot(FIRST, current).validate()
    old, restored = previous.split(b"\n"), current.split(b"\n")
    for start, removed, added in SPANS:
        was = old[start:start + removed]
        now = restored[start:start + added]
        m.require(len(was) == removed and len(now) == added and was != now, "delta span")
        restored[start:start + added] = was
    m.require(b"\n".join(restored) == previous, "342 to 341 reverse mismatch")
    m.require(all(current.count(token) == 1 for token in (
        b'const APP_BUILD_ID = "GIS-V2-PROFILE-WRITER-A";', b"const APP_BUILD_NUM = 342;",
        b'"tmar-gis-profile-writer-v1"', b'document.addEventListener("DOMContentLoaded", gisProfile.start, {once:true});',
        b'if (!event.isTrusted || offline === state.forceOffline) return;'))
        and current.count(b"gisProfile.forWrite().setItem(") == 23
        and current.count(b"gisProfile.forWrite().removeItem(") == 24
        and current.count(b"if (!gisProfile.writable())") == 6
        and not any(x in current for x in (b"localStorage.setItem(", b"localStorage.removeItem(",
                                           b"localStorage.clear(", b"@import url('https://fonts.googleapis.com/")),
        "342 ownership and offline controls")


def check_edge(batch, platform):
    m.require(len(batch) == 5 and all(
        (row["source"], row["sha256"], row["status"]) == (SOURCE, SHA, "PASS_SCOPED")
        and row["profileRemoved"] is True for row in batch), "Edge receipt identity")
    profile, race, back, legacy, consent = batch
    for row, mode, count, docs in ((profile, "profile", 10, 8), (race, "race", 3, 2),
                                   (back, "history", 3, 4), (legacy, "legacy", 3, 2)):
        m.require(row["platform"] == platform and row["scenario"] == "--" + mode + "-342"
                  and row["errors"] == row["refused"] == 0 and row["documents"] == docs
                  and row["baseline"] == BASELINE.source_commit and len(row["tests"]) == count
                  and row["physicalDevice"] is row["releaseAuthorized"] is False,
                  "Edge profile coverage")
    m.require(profile["blockedWriterStorageCalls"] == profile["blockedWriterDBCalls"] == 0
              and profile["hiddenState"] == "paused" and back["retainedDocument"] is False
              and legacy["legacyCanOverwrite"] is True
              and (legacy["activePoints"], legacy["persistedPoints"], legacy["exportedPoints"])
              == (2, 1, 2), "old tabs, history or recorder limit")
    m.require(consent["os"] == platform and consent["bytes"] == SIZE
              and consent["documents"] == 7 and len(set(consent["cases"])) == 11
              and consent["blocked"] == consent["realProviderTransfers"] == 0
              and consent["errors"] == [], "consent or provider access")
    return [profile["tests"], race["tests"], back["tests"], legacy["tests"], consent["cases"]]


def check_receipts(files):
    m.require(set(files) == set(PINNED) and all(m.sha(files[k]) == v for k, v in PINNED.items()),
              "Build342 receipt set or digest")
    review = files[WRITER + "REVIEW.md"]
    report = files[WRITER + "REPORT.md"]
    m.require(SOURCE.encode() in report and SHA.encode() in report
              and b"REVIEW ESTERNA POST-HOC PENDING" in review
              and b"PASS scoped" in review and MERGE.encode() in files[MAIN + "REPORT.md"],
              "342 scoped review")
    source = p.decoded(files[WRITER + "provenance.json"])
    link = p.decoded(files[MAIN + "integration.json"])
    m.require(source["candidate"] == asdict(FIRST) and source["entryMain"] == PARENT
              and source["base"] == prior.SHA and source["runtimeDelta"]["reverse"] is True
              and source["raw"]["gitEqual"] is link["raw"]["git_equal"] is True
              and link["raw"]["sha256"] == source["raw"]["sha256"] == SHA
              and link["integration"]["merge"] == MERGE
              and link["integration"]["parents"] == [BEFORE, SOURCE]
              and link["publisher_mac_sha256"] == PINNED[MAIN + "publisher-mac.json"]
              and link["production_authorized"] is link["live_changed"] is False,
              "342 Git and packet provenance")
    attempts = p.decoded(files[WRITER + "attempts.json"])
    m.require(len(attempts) == 5 and all(row["status"] == "INCOMPLETE" for row in attempts),
              "incomplete tests kept distinct")
    m.require(check_edge(p.decoded(files[WRITER + "edge-win.json"]), "win32")
              == check_edge(p.decoded(files[WRITER + "edge-mac.json"]), "darwin"),
              "Edge platforms disagree")
    views = p.decoded(files[WRITER + "webkit-mac.json"])
    m.require([len(v["tests"]) for v in views] == [6, 9] and "visible 390" in views[1]["tests"][-1]
              and all((v["source"], v["sha256"], v["inputMain"]) == (SOURCE, SHA, PARENT)
                      and v["status"] == "PASS_SCOPED"
                      and v["experimental"] is v["releaseAuthorized"] is False for v in views),
              "WebKit visible and offscreen receipts")
    tls = p.decoded(files[WRITER + "tls-mac.json"])
    m.require(tls["identity"] == asdict(FIRST) and tls["input_main"] == PARENT
              and tls["https_get"] == tls["https_head"] == 6 and len(tls["assets"]) == 5
              and tls["credential_refusals"] == 6 and tls["private_routes_denied"] == 5
              and tls["wrong_host_rejected"] and tls["untrusted_tls_rejected"] and tls["post_rejected"]
              and tls["install_authorized"] is tls["release_authorized"] is False, "342 TLS receipt")
    lab = p.decoded(files[MAIN + "publisher-mac.json"])
    packet = lab["packet"]
    m.require(lab["status"] == "PASS_SCOPED" and packet["scope"] == "CANDIDATE_PREPARATION_ONLY"
              and lab["merge"] == packet["observed_local_main"] == MERGE
              and all(packet[k] == v for k, v in asdict(FIRST).items())
              and lab["production_first_release_pin"] == 341 and lab["candidate_excluded_by_341_pin"]
              and lab["release_authorized"] is lab["install_authorized"] is packet["release_authorized"] is False
              and lab["tls_negative_with_positive_control"] and lab["temporary_site_removed"],
              "historical publisher receipt before repin")
    tasks = lab["transactions"]
    m.require([(r["active_build"], r["local_result"], r["build_http_https"]) for r in tasks] == [
        (337, "ROLLED_BACK_VERIFIED", [[337, 200, 200], [342, 200, 0], [337, 200, 200]]),
        (342, "TECHNICAL_RELEASE_VERIFIED", [[337, 200, 200], [342, 200, 200]])]
        and all(r["verified_files"] == 6 and r["backup_337_exact_mode_0600"]
                and r["journal_pending"] is False for r in tasks), "342 local rollback")


def verify(checkout, head):
    repo = Path(checkout).resolve(strict=True)
    authority = a.GitAuthority(repo)
    m.require(m.hexid(head, 40) and authority.fresh_main() == head, "source cache stale")
    data, packet = prep.candidate(repo, SOURCE, head, BLOB, SHA, SIZE, FIRST.build, FIRST.block_id)
    m.require(m.candidate_identity(packet, data).identity == FIRST, "candidate identity")
    result = verify_history(repo, head, data)
    m.require(authority.fresh_main() == head and prep.line(repo, "rev-parse", "HEAD") == head
              and prep.line(repo, "rev-parse", "refs/remotes/origin/main") == head, "HEAD drift")
    return result


def verify_history(repo, head, data):
    """Check the exact 342 predecessor and its evidence without granting release authority."""
    for start, end in ((MERGE, EVIDENCE_COMMIT), (EVIDENCE_COMMIT, head),
                       (prior.EVIDENCE_COMMIT, PARENT), (PARENT, BEFORE)):
        prep.git(repo, "merge-base", "--is-ancestor", start, end)
    for commit, parents in ((SOURCE, [PARENT]), (MERGE, [BEFORE, SOURCE])):
        m.require(prep.line(repo, "show", "-s", "--format=%P", commit) == " ".join(parents)
                  and prep.git(repo, "diff", "--no-ext-diff", "--no-renames", "--name-only",
                               "-z", parents[0], commit) == m.RUNTIME.encode() + b"\0",
                  "342 merge and source must be runtime-only")
    for ref, oid in ((PARENT, prior.BLOB), (BEFORE, prior.BLOB), (MERGE, BLOB), (EVIDENCE_COMMIT, BLOB)):
        m.require(prep.git(repo, "ls-tree", "-z", ref, "--", m.RUNTIME) ==
                  f"100644 blob {oid}\t{m.RUNTIME}\0".encode(), "342 lineage")
    previous = history.runtime_at(repo, prior.FIRST, head)
    verify_delta(previous, data)
    historical = prior.verify_history(repo, head, previous)
    files = {path: history.pinned(repo, EVIDENCE_COMMIT, head, path, digest)
             for path, digest in PINNED.items()}
    check_receipts(files)
    return {
        "schema": "TMAR_GIS_BUILD342_EVIDENCE_OBSERVATION_V1",
        "observed_main": head, "candidate": asdict(FIRST), "baseline": asdict(BASELINE),
        "evidence_commit": EVIDENCE_COMMIT, "pinned_evidence": dict(PINNED),
        "historical_341": historical, "cumulative_reverse_exact": True,
        "edge_consent_per_platform": 11, "visible_webkit": 9, "local_recovery_verified": True,
        "fallback_337_policy_mismatch": historical["fallback_337_policy_mismatch"],
        "legacy_tab_overwrite": "FINDING", "hidden_web_gps": "paused",
        "physical_device_qa": False, "external_review": "PENDING_POST_HOC",
        "release_authorized": False, "scope": "PINNED_EXISTING_EVIDENCE_VERIFICATION_ONLY",
    }
