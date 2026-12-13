"""Read-only verification of the first 343 release over the migrated 337.

Require the reviewed GPS delta, its exact integration and recovery receipts,
and all earlier evidence. This verifier issues no permission or signature.
"""
from dataclasses import asdict
from pathlib import Path

import artifact_publisher as p
import git_authority as a
import prepare_artifact as prep
import publication_model as m
import verify_build339_evidence as history
import verify_build342_evidence as prior

BASELINE = prior.BASELINE
PARENT = "a9e0319e664c1283b2a6cf94ef46d75d070f19ce"
BEFORE = "90f724849965930e24c9991606904358c568dce7"
SOURCE = "42002ad5b2779d4d4b58e612a2033bd4336141d8"
MERGE = "6a441bb860cbe7ab13ea4360b4eaeaca444eb3c7"
BLOB = "f607854efd37748f09f7d8ff4c3150ae08d6342b"
SHA = "320215580a64b9d91b768331a9243ee83b2e7785c9bbcce5b403e8c36f2867a2"
SIZE = 11575068
FIRST = m.Identity(SOURCE, BLOB, SHA, SIZE, 343, "GIS-LAST-GPS-A")
EVIDENCE_COMMIT = "d797fa2370ae21ecb2af98b53bac7dcbc77b86b8"
GPS = "docs/orchestrator/evidence/2026-12-14-gis-last-gps-343/"
MAIN = "docs/orchestrator/evidence/2026-12-14-gis-v2-main-343/"
PINNED = {
    GPS + "REPORT.md": "4bf2c8f328af9ecca514aba1ef4b736210f2054f91ba3c9da46cb8e5f9cb61b5",
    GPS + "REVIEW.md": "6c1576cd05d63e6781115b17dd3a515ee8c4e523f8ed2691ff795e206a48b6f4",
    GPS + "attempts.json": "87b37b9da2aa442917ef55ab0dec5fdec721a10a916a1511a06d4d5d62ea74b4",
    GPS + "edge-mac.json": "352ff32f7ea0961114fe4418f34517d43befaf0cfb48534f9b85e6938c85feaf",
    GPS + "edge-win.json": "0664a2f2ad166f0e0a2186721d8ac5a1f119849e9cfd7f3c25df495a51d0c457",
    GPS + "provenance.json": "28c8e59be803a79ea4ce1969ef9dd7dff2f50f392a416121375083f3d5f705ec",
    GPS + "tls-mac.json": "1459b51e0d0e2fd893fda7ecaa7159499f64998a7e5a7332e80dad3e3118501f",
    GPS + "webkit-mac.json": "d03d27c5f70862082885e6b128fd1af6d717f5f35f1e8807bcb9ca5fabb7db10",
    MAIN + "REPORT.md": "ce8d3ddf16b4955b002cec180b8b6b733c802efafdaf9aa788db907d3e36b5d6",
    MAIN + "integration.json": "76b70da2e5eba69f2523718d76e96d8eb373d1a14f5c5c29981c52053afdd0cb",
    MAIN + "publisher-mac.json": "5891adb753e78100b1c904a49986c4148c9f4558d1ccd5b2a88945f2f978e59c",
}
REQUIRED_SIGNED_FILES = {**prior.REQUIRED_SIGNED_FILES, **PINNED}

# Zero-based line in 342, number replaced, number inserted in 343.
SPANS = (
    (354, 1, 5), (13977, 1, 7), (18650, 1, 5), (27225, 1, 2), (27254, 1, 2),
    (27271, 1, 1), (27306, 4, 4), (30184, 1, 2), (53232, 1, 2), (55008, 1, 71),
    (55331, 1, 2), (55387, 1, 2), (55425, 9, 7), (77519, 1, 1), (83692, 7, 4),
    (93376, 2, 4), (109337, 1, 2), (109391, 2, 2), (111700, 1, 4),
)


def require_identity(target, baseline, decision):
    m.require(type(target) is m.Identity and type(baseline) is m.Identity,
              "release identity types")
    target.validate()
    baseline.validate()
    m.require(baseline == BASELINE and target == FIRST,
              "first release must be exact Build343 over migrated Build337")
    m.require(type(decision) is dict and decision.get("evidence_commit") == EVIDENCE_COMMIT
              and type(decision.get("evidence_files")) is dict
              and decision["evidence_files"] == REQUIRED_SIGNED_FILES,
              "signed Build343 evidence pins missing or changed")


def verify_delta(previous, current):
    m.Snapshot(prior.FIRST, previous).validate()
    m.Snapshot(FIRST, current).validate()
    old, restored = previous.split(b"\n"), current.split(b"\n")
    for start, removed, added in SPANS:
        was = old[start:start + removed]
        now = restored[start:start + added]
        m.require(len(was) == removed and len(now) == added and was != now, "delta span")
        restored[start:start + added] = was
    m.require(b"\n".join(restored) == previous, "343 to 342 reverse mismatch")
    m.require(all(current.count(token) == 1 for token in (
        b'const APP_BUILD_ID = "GIS-LAST-GPS-A";', b"const APP_BUILD_NUM = 343;",
        b'const GPS_START_KEY = "coordconv_gps_start_v1";', b"gisGpsStart.bind();",
        b"initMiniMapOnStartup(fromHash ? null : gisGpsStart.center());",
        b'"tmar-gis-profile-writer-v1"', b'document.addEventListener("DOMContentLoaded", gisProfile.start, {once:true});',
        b'if (!event.isTrusted || offline === state.forceOffline) return;'))
        and current.count(b"gisGpsStart.remember(pos)") == 4
        and current.count(b"navigator.geolocation.getCurrentPosition(") == 3
        and current.count(b"navigator.geolocation.watchPosition(") == 1
        and current.count(b"gisProfile.forWrite().setItem(") == 23
        and current.count(b"gisProfile.forWrite().removeItem(") == 25
        and current.count(b"if (!gisProfile.writable())") == 6
        and not any(x in current for x in (b"localStorage.setItem(", b"localStorage.removeItem(",
                                           b"localStorage.clear(", b"@import url('https://fonts.googleapis.com/")),
        "343 GPS, ownership and offline controls")


def check_edge(row, platform):
    m.require((row["source"], row["sha256"], row["platform"]) == (SOURCE, SHA, platform)
              and row["status"] == "PASS_SCOPED" and row["profileRemoved"] is True
              and row["baseline"] == BASELINE.source_commit and row["documents"] == 19
              and row["errors"] == row["refused"] == 0 and not any(row["baselineStubs"].values())
              and len(set(row["tests"])) == 16
              and row["physicalDevice"] is row["releaseAuthorized"] is False, "343 Edge coverage")
    return row["tests"]


def check_receipts(files):
    m.require(set(files) == set(PINNED) and all(m.sha(files[k]) == v for k, v in PINNED.items()),
              "Build343 receipt set or digest")
    review, report = files[GPS + "REVIEW.md"], files[GPS + "REPORT.md"]
    m.require(SOURCE.encode() in report and SHA.encode() in report
              and b"EXTERNAL_REVIEW_POST_HOC_PENDING" in review and b"PASS_SCOPED" in review
              and MERGE.encode() in files[MAIN + "REPORT.md"], "343 scoped review")
    source = p.decoded(files[GPS + "provenance.json"])
    link = p.decoded(files[MAIN + "integration.json"])
    m.require(source["identity"] == asdict(FIRST) and source["parent"] == PARENT
              and source["input_sha256"] == prior.SHA and source["checked_exact_reverse"] is True
              and source["files"] == [m.RUNTIME] and source["live_build"] == 337
              and source["installed"] is source["release_authorized"] is False
              and source["changes_zero_based_342"] == [list(span) for span in SPANS]
              and link["input"]["main"] == BEFORE and link["input"]["source"] == SOURCE
              and link["raw"]["git_equal"] is True and link["raw"]["sha256"] == SHA
              and link["raw"]["status"] == 200 and link["raw"]["size_bytes"] == SIZE
              and link["integration"]["merge"] == MERGE and link["integration"]["parents"] == [BEFORE, SOURCE]
              and link["publisher_mac_sha256"] == PINNED[MAIN + "publisher-mac.json"]
              and link["production_authorized"] is link["live_changed"] is False,
              "343 Git and packet provenance")
    attempts = p.decoded(files[GPS + "attempts.json"])
    m.require(attempts["windows"][0]["outcome"] == "INCOMPLETE", "first launcher attempt distinguished")
    m.require(check_edge(p.decoded(files[GPS + "edge-win.json"]), "win32")
              == check_edge(p.decoded(files[GPS + "edge-mac.json"]), "darwin"), "Edge platforms disagree")
    wk = p.decoded(files[GPS + "webkit-mac.json"])
    m.require((wk["source"], wk["sha256"], wk["inputMain"]) == (SOURCE, SHA, PARENT)
              and wk["status"] == "PASS_SCOPED" and len(wk["tests"]) == 5 and "offscreen" in wk["scope"]
              and wk["experimental"] is wk["releaseAuthorized"] is False, "343 WebKit reload receipt")
    tls = p.decoded(files[GPS + "tls-mac.json"])
    m.require(tls["identity"] == asdict(FIRST) and tls["input_main"] == PARENT
              and tls["https_get"] == tls["https_head"] == 6 and len(tls["assets"]) == 5
              and tls["credential_refusals"] == 6 and tls["private_routes_denied"] == 5
              and tls["wrong_host_rejected"] and tls["untrusted_tls_rejected"] and tls["post_rejected"]
              and tls["rejected_readers"] == [340, 341, 342] and tls["fixture_removed"] is True
              and tls["install_authorized"] is tls["release_authorized"] is False, "343 TLS receipt")
    lab = p.decoded(files[MAIN + "publisher-mac.json"])
    packet = lab["packet"]
    m.require(lab["status"] == "PASS_SCOPED" and packet["scope"] == "CANDIDATE_PREPARATION_ONLY"
              and lab["merge"] == packet["observed_local_main"] == MERGE
              and all(packet[k] == v for k, v in asdict(FIRST).items())
              and lab["production_first_release_pin"] == 342 and lab["candidate_excluded_by_342_pin"] is True
              and lab["release_authorized"] is lab["install_authorized"] is packet["release_authorized"] is False
              and lab["tls_negative_with_positive_control"] and lab["temporary_site_removed"],
              "historical publisher receipt before repin")
    tasks = lab["transactions"]
    m.require([(r["active_build"], r["local_result"], r["build_http_https"]) for r in tasks] == [
        (337, "ROLLED_BACK_VERIFIED", [[337, 200, 200], [343, 200, 0], [337, 200, 200]]),
        (343, "TECHNICAL_RELEASE_VERIFIED", [[337, 200, 200], [343, 200, 200]])]
        and all(r["verified_files"] == 6 and r["backup_337_exact_mode_0600"]
                and r["journal_pending"] is False for r in tasks), "343 local rollback")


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
    """Verify the exact 343 predecessor and receipts without granting release authority."""
    for start, end in ((MERGE, EVIDENCE_COMMIT), (EVIDENCE_COMMIT, head),
                       (prior.EVIDENCE_COMMIT, PARENT), (PARENT, BEFORE)):
        prep.git(repo, "merge-base", "--is-ancestor", start, end)
    for commit, parents in ((SOURCE, [PARENT]), (MERGE, [BEFORE, SOURCE])):
        m.require(prep.line(repo, "show", "-s", "--format=%P", commit) == " ".join(parents)
                  and prep.git(repo, "diff", "--no-ext-diff", "--no-renames", "--name-only",
                               "-z", parents[0], commit) == m.RUNTIME.encode() + b"\0",
                  "343 merge and source must be runtime-only")
    for ref, oid in ((PARENT, prior.BLOB), (BEFORE, prior.BLOB), (MERGE, BLOB), (EVIDENCE_COMMIT, BLOB)):
        m.require(prep.git(repo, "ls-tree", "-z", ref, "--", m.RUNTIME) ==
                  f"100644 blob {oid}\t{m.RUNTIME}\0".encode(), "343 lineage")
    previous = history.runtime_at(repo, prior.FIRST, head)
    verify_delta(previous, data)
    historical = prior.verify_history(repo, head, previous)
    files = {path: history.pinned(repo, EVIDENCE_COMMIT, head, path, digest)
             for path, digest in PINNED.items()}
    check_receipts(files)
    return {
        "schema": "TMAR_GIS_BUILD343_EVIDENCE_OBSERVATION_V1",
        "observed_main": head, "candidate": asdict(FIRST), "baseline": asdict(BASELINE),
        "evidence_commit": EVIDENCE_COMMIT, "pinned_evidence": dict(PINNED),
        "historical_342": historical, "cumulative_reverse_exact": True,
        "edge_gps_per_platform": 16, "webkit_reload_offscreen": 5, "local_recovery_verified": True,
        "fallback_337_policy_mismatch": historical["fallback_337_policy_mismatch"],
        "legacy_tab_overwrite": historical["legacy_tab_overwrite"],
        "hidden_web_gps": historical["hidden_web_gps"],
        "physical_device_qa": False, "external_review": "PENDING_POST_HOC",
        "release_authorized": False, "scope": "PINNED_EXISTING_EVIDENCE_VERIFICATION_ONLY",
    }
