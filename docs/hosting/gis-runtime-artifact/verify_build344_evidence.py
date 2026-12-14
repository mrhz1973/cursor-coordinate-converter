"""Verify the exact 344 GPS rollback fix and its inherited evidence.

Local recovery is scoped. The 337 network finding is still a release hold.
This verifier cannot grant a signature or production approval.
"""
from dataclasses import asdict
from pathlib import Path

import artifact_publisher as p
import git_authority as a
import prepare_artifact as prep
import publication_model as m
import verify_build339_evidence as history
import verify_build343_evidence as prior

BASELINE = prior.BASELINE
PARENT = "c3c2ccda268862946906acfcd1b89170cb644a76"
BEFORE = "cb139fd92deb8f3c5c72c0ca457e250b27d44c15"
SOURCE = "ba8d6ae2d8647e31d8f8a391e054ba630921cce1"
MERGE = "ced45ee71b58bb18e53f60d1453e392821214bab"
BLOB = "a61e0d019d15b1db91a0f50e4e5981937e691a8d"
SHA = "83322445e21d1862f2363458da85683c080705cc7bd5890d8026fa1b8144ab5a"
SIZE = 11576573
FIRST = m.Identity(SOURCE, BLOB, SHA, SIZE, 344, "GIS-GPS-ROLLBACK-A")
EVIDENCE_COMMIT = "9955ce8b30618d13b24e8b33992219cb54cc0e40"
GPS = "docs/orchestrator/evidence/2026-12-14-gis-gps-rollback-344/"
MAIN = "docs/orchestrator/evidence/2026-12-14-gis-v2-main-344/"
PINNED = {
    GPS + "REPORT.md": "2b0915fa73b5a682e370ef377129c55f3cfaeab0ad48e54040bbd02eab4f0208",
    GPS + "REVIEW.md": "6970159f642d1cb9efaf4f6f0a140cb72faa12310158507091063af35925648a",
    GPS + "consent-mac.json": "0d1f815f277812b3fe11d178537d3737c870072ce2977ffdb4ecd88c36bb99ed",
    GPS + "consent-win.json": "bbcf76cb7831961c0db34140fcf33afbbaf518066ca12f65c14d1bf1d6546d7d",
    GPS + "edge-mac.json": "b2af97cd442c56c296248eb7a9d3c6091ee1ec134dba96d75d6944c7977fd7df",
    GPS + "edge-win.json": "8afb2cd1b8b7e4e9fc5bd841eb4edef2a1b0bf4b642c4be924fe7b01a0bd4e82",
    GPS + "provenance.json": "9a69d49c913b376ef8e52b5a79da7ded43ebbdfe801f1160728746b7cb2d0b3c",
    GPS + "restore-mac.json": "bd003cd21c47956ba18c52728364950c359221d93c0411b87251594d6af2236b",
    GPS + "restore-win.json": "6498fca86ae33a389f40332f0be478b46dcb387301b0c0d051d808e0e85d6d4e",
    GPS + "tls-mac.json": "bac298786d2a973ef14e6ef81418541b01929afc595a07bc99f21fddce04ce4f",
    GPS + "webkit-mac.json": "d2cbcaac89db8913faaa48201655fbe2f421a1b9732cb23f0c79d2fabfd430fe",
    MAIN + "REPORT.md": "36882dc831ad330bbcb9dbd2fd606eddaaaf1d2b8834e3fa936523bdfa2096ae",
    MAIN + "integration.json": "14e53bf5c3046274bc0118887adf34b7aea8369df0e5a73e2ceb065120367712",
    MAIN + "publisher-mac.json": "47343a8736d6cf4ff2a52120848bb25a0e60a3e9cb5ad65d5a8de13a71158910",
    MAIN + "slow-344-mac.json": "e18a925c94f2a8516233973fc14608b50fbaca3a3c5e93c8addbfc760a7f41d8",
}
REQUIRED_SIGNED_FILES = {**prior.REQUIRED_SIGNED_FILES, **PINNED}

# Zero-based line in 343, number replaced, number inserted in 344.
SPANS = (
    (27322, 2, 2), (27325, 1, 1), (29862, 0, 2), (55033, 1, 2),
    (55046, 0, 19), (55049, 3, 1), (55053, 0, 2), (55055, 1, 6),
    (55061, 1, 15), (55067, 14, 1), (55093, 1, 1), (109425, 1, 1),
)


def require_identity(target, baseline, decision):
    m.require(type(target) is m.Identity and type(baseline) is m.Identity,
              "release identity types")
    target.validate()
    baseline.validate()
    m.require(baseline == BASELINE and target == FIRST,
              "first release must be exact Build344 over migrated Build337")
    m.require(type(decision) is dict and decision.get("evidence_commit") == EVIDENCE_COMMIT
              and type(decision.get("evidence_files")) is dict
              and decision["evidence_files"] == REQUIRED_SIGNED_FILES,
              "signed Build344 evidence pins missing or changed")


def verify_delta(previous, current):
    m.Snapshot(prior.FIRST, previous).validate()
    m.Snapshot(FIRST, current).validate()
    old, restored = previous.split(b"\n"), current.split(b"\n")
    for start, removed, added in SPANS:
        was = old[start:start + removed]
        now = restored[start:start + added]
        m.require(len(was) == removed and len(now) == added and was != now, "delta span")
        restored[start:start + added] = was
    m.require(b"\n".join(restored) == previous, "344 to 343 reverse mismatch")
    m.require(all(current.count(token) == 1 for token in (
        b'const APP_BUILD_ID = "GIS-GPS-ROLLBACK-A";', b"const APP_BUILD_NUM = 344;",
        b'const GPS_START_KEY = "coordconv_gps_start_v1";', b"gisGpsStart.bind(gisGpsStart.restore(stored));",
        b"function saveAnchor(storage, next){", b"if (next) record.gpsReopen = next;",
        b"if (anchor) payload.gpsReopen = anchor;",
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
        "344 GPS, ownership and offline controls")


def check_edge(row, platform):
    m.require((row["source"], row["sha256"], row["platform"]) == (SOURCE, SHA, platform)
              and row["status"] == "PASS_SCOPED" and row["profileRemoved"] is True
              and row["baseline"] == BASELINE.source_commit and row["documents"] == 19
              and row["errors"] == row["refused"] == 0 and not any(row["baselineStubs"].values())
              and len(set(row["tests"])) == 16
              and row["physicalDevice"] is row["releaseAuthorized"] is False, "344 Edge coverage")
    return row["tests"]


def check_restore(row, platform):
    m.require((row["source"], row["sha256"], row["platform"]) == (SOURCE, SHA, platform)
              and row["baseline"] == BASELINE.source_commit and row["finalBuild"] == FIRST.build
              and row["profileRemoved"] is True and row["documents"] == 20
              and len(set(row["tests"])) == 17 and row["errors"] == row["refused"] == 0
              and row["status"] == "FINDING"
              and row["holds"] == [row["finding"]] == ["337 implicit requests intercepted by local fixtures"]
              and all(row["baselineStubs"][k] > 0 for k in ("font", "meteo", "carto"))
              and row["dataRoundTrip"] == row["erasure"] == "PASS_SCOPED"
              and row["forgotOnRollbackWithoutReset"] is True
              and row["anchorAt337Boot"] is row["anchorAfter337HistoryClear"] is False
              and row["anchorAfter337FullReset"] is row["physicalDevice"] is row["releaseAuthorized"] is False,
              "344 rollback erasure, data or network finding")
    return row["tests"]


def check_consent(row, platform):
    m.require((row["source"], row["sha256"], row["bytes"], row["os"]) == (SOURCE, SHA, SIZE, platform)
              and row["status"] == "PASS_SCOPED" and row["profileRemoved"] is True
              and len(set(row["cases"])) == 11 and row["documents"] == 7 and row["errors"] == []
              and row["realProviderTransfers"] == row["blocked"] == 0, "344 network consent")
    return row["cases"]


def check_receipts(files):
    m.require(set(files) == set(PINNED) and all(m.sha(files[k]) == v for k, v in PINNED.items()),
              "Build344 receipt set or digest")
    review, report = files[GPS + "REVIEW.md"], files[GPS + "REPORT.md"]
    m.require(SOURCE.encode() in report and SHA.encode() in report
              and b"EXTERNAL_REVIEW_POST_HOC_PENDING" in review and b"PASS_SCOPED" in review
              and MERGE.encode() in files[MAIN + "REPORT.md"], "344 scoped review")
    source = p.decoded(files[GPS + "provenance.json"])
    link = p.decoded(files[MAIN + "integration.json"])
    m.require(source["identity"] == asdict(FIRST) and source["parent"] == PARENT
              and source["input_sha256"] == prior.SHA and source["checked_exact_reverse"] is True
              and source["files"] == [m.RUNTIME] and source["live_build"] == 337
              and source["installed"] is source["release_authorized"] is False
              and source["changes_zero_based_343"] == [list(span) for span in SPANS]
              and link["input"]["main"] == BEFORE and link["input"]["source"] == SOURCE
              and link["raw"]["git_equal"] is True and link["raw"]["sha256"] == SHA
              and link["raw"]["status"] == 200 and link["raw"]["size_bytes"] == SIZE
              and link["integration"]["merge"] == MERGE and link["integration"]["parents"] == [BEFORE, SOURCE]
              and link["publisher_mac_sha256"] == PINNED[MAIN + "publisher-mac.json"]
              and link["slow_mac_sha256"] == PINNED[MAIN + "slow-344-mac.json"]
              and link["production_authorized"] is link["live_changed"] is link["production_rule_changed"] is False,
              "344 Git and packet provenance")
    for name, check in (("edge", check_edge), ("restore", check_restore), ("consent", check_consent)):
        m.require(check(p.decoded(files[GPS + name + "-win.json"]), "win32")
                  == check(p.decoded(files[GPS + name + "-mac.json"]), "darwin"), name + " platforms disagree")
    wk = p.decoded(files[GPS + "webkit-mac.json"])
    m.require((wk["source"], wk["sha256"], wk["inputMain"]) == (SOURCE, SHA, PARENT)
              and wk["status"] == "PASS_SCOPED" and len(set(wk["tests"])) == 9 and "offscreen" in wk["scope"]
              and wk["baselineSha256"] == BASELINE.sha256 and wk["sequence"] == ["344", "344", "337", "344", "344"]
              and wk["experimental"] is wk["releaseAuthorized"] is wk["physicalDevice"] is False, "344 WebKit reload receipt")
    tls = p.decoded(files[GPS + "tls-mac.json"])
    m.require(tls["identity"] == asdict(FIRST) and tls["input_main"] == PARENT
              and tls["https_get"] == tls["https_head"] == 6 and len(tls["assets"]) == 5
              and tls["credential_refusals"] == 6 and tls["private_routes_denied"] == 5
              and tls["wrong_host_rejected"] and tls["untrusted_tls_rejected"] and tls["post_rejected"]
              and tls["rejected_readers"] == [340, 341, 342, 343]
              and tls["fixture_removed"] is tls["production_preparer_rejected"] is True
              and tls["install_authorized"] is tls["release_authorized"] is False, "344 TLS receipt")
    slow = p.decoded(files[MAIN + "slow-344-mac.json"])
    response = slow["response"]
    m.require(slow["scope"] == "LOOPBACK_ONLY" and slow["candidate"] == FIRST.build and slow["merge"] == MERGE
              and slow["release_authorized"] is False and slow["fixture_removed"] is True
              and response["sha256"] == SHA and response["decoded"] == SIZE and response["http"] == 200
              and response["slow"] is response["gzip_finished"] is response["complete"] is response["exact"] is True
              and response["verified_tls"] == "TLSv1.3" and response["appended_504"] is False,
              "344 slow transfer")
    lab = p.decoded(files[MAIN + "publisher-mac.json"])
    packet = lab["packet"]
    m.require(lab["status"] == "PASS_SCOPED" and packet["scope"] == "CANDIDATE_PREPARATION_ONLY"
              and lab["merge"] == packet["observed_local_main"] == MERGE
              and all(packet[k] == v for k, v in asdict(FIRST).items())
              and lab["production_first_release_pin"] == 343 and lab["candidate_excluded_by_343_pin"] is True
              and lab["release_authorized"] is lab["install_authorized"] is packet["release_authorized"] is False
              and lab["missing_evidence_refused"] is True and lab["tls_negative_with_positive_control"] and lab["temporary_site_removed"],
              "historical publisher receipt before repin")
    tasks = lab["transactions"]
    m.require([(r["active_build"], r["local_result"], r["build_http_https"]) for r in tasks] == [
        (337, "ROLLED_BACK_VERIFIED", [[337, 200, 200], [344, 200, 0], [337, 200, 200]]),
        (344, "TECHNICAL_RELEASE_VERIFIED", [[337, 200, 200], [344, 200, 200]])]
        and all(r["verified_files"] == 6 and r["backup_337_exact_mode_0600"]
                and r["journal_pending"] is False for r in tasks), "344 local rollback")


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
    """Historical proof for a later build, never permission to publish 344."""
    for start, end in ((MERGE, EVIDENCE_COMMIT), (EVIDENCE_COMMIT, head),
                       (prior.EVIDENCE_COMMIT, PARENT), (PARENT, BEFORE)):
        prep.git(repo, "merge-base", "--is-ancestor", start, end)
    for commit, parents in ((SOURCE, [PARENT]), (MERGE, [BEFORE, SOURCE])):
        m.require(prep.line(repo, "show", "-s", "--format=%P", commit) == " ".join(parents)
                  and prep.git(repo, "diff", "--no-ext-diff", "--no-renames", "--name-only",
                               "-z", parents[0], commit) == m.RUNTIME.encode() + b"\0",
                  "344 merge and source must be runtime-only")
    for ref, oid in ((PARENT, prior.BLOB), (BEFORE, prior.BLOB), (MERGE, BLOB), (EVIDENCE_COMMIT, BLOB)):
        m.require(prep.git(repo, "ls-tree", "-z", ref, "--", m.RUNTIME) ==
                  f"100644 blob {oid}\t{m.RUNTIME}\0".encode(), "344 lineage")
    previous = history.runtime_at(repo, prior.FIRST, head)
    verify_delta(previous, data)
    historical = prior.verify_history(repo, head, previous)
    files = {path: history.pinned(repo, EVIDENCE_COMMIT, head, path, digest)
             for path, digest in PINNED.items()}
    check_receipts(files)
    return {
        "schema": "TMAR_GIS_BUILD344_EVIDENCE_OBSERVATION_V1",
        "observed_main": head, "candidate": asdict(FIRST), "baseline": asdict(BASELINE),
        "evidence_commit": EVIDENCE_COMMIT, "pinned_evidence": dict(PINNED),
        "historical_343": historical, "cumulative_reverse_exact": True,
        "edge_gps_per_platform": 16, "webkit_reload_offscreen": 9, "local_recovery_verified": True,
        "rollback_gps_erasure": "PASS_SCOPED", "rollback_data_round_trip": "PASS_SCOPED",
        "edge_restore_per_platform": 17, "edge_consent_per_platform": 11, "slow_loopback_exact": True,
        "fallback_337_policy_mismatch": historical["fallback_337_policy_mismatch"],
        "legacy_tab_overwrite": historical["legacy_tab_overwrite"],
        "hidden_web_gps": historical["hidden_web_gps"],
        "physical_device_qa": False, "external_review": "PENDING_POST_HOC",
        "release_authorized": False, "scope": "PINNED_EXISTING_EVIDENCE_VERIFICATION_ONLY",
    }
