"""Verify 345 and the separate, recovery-only 337E.

This read-only check cannot grant installation or release permission.
"""
from dataclasses import asdict
from pathlib import Path

import artifact_publisher as p
import emergency_337 as emergency
import git_authority as a
import prepare_artifact as prep
import publication_model as m
import verify_build339_evidence as history
import verify_build344_evidence as prior

BASELINE = prior.BASELINE
EMERGENCY = emergency.RESCUE
FIRST = emergency.TARGET
PARENT = "eb6fc36a006e45c64e35339ae5fb5fdb046f4534"
BEFORE = "bd3b4e95ced51873a099d3f4dee878b968b4b42d"
MERGE = "866c128345cae5becf736db41571ce7156ef1491"
SOURCE, BLOB, SHA, SIZE = FIRST.source_commit, FIRST.git_blob_oid, FIRST.sha256, FIRST.size_bytes
EVIDENCE_COMMIT = "749b14d3c4578e4ace9ef9c5da1c204ffbfad4c7"
GPS = "docs/orchestrator/evidence/2026-12-14-gis-compact-recovery-345/"
MAIN = "docs/orchestrator/evidence/2026-12-14-gis-v2-main-345/"
PINNED = {
    GPS + "compact-mac.json": "9110170307342d26eefe4614c261525ac860c226482cc4019e0175f65910d9d3",
    GPS + "compact-win.json": "af215c0accf7025c1830421b2c778d67e30f0b8a1014281614ec6681be3217d2",
    GPS + "consent-mac.json": "f78358cf08bff71f7d61feaa93faf05e8e574e3b93d28e65c6eaa0fc9e97081d",
    GPS + "consent-win.json": "8a9b58e4b597ad4d08bdf9497e4e4c3e09e62886c2a8c80a5a6f0e1f13fc40a7",
    GPS + "edge-mac.json": "e4180d75aab3172a96af42fd711e91531e3bd7f61cb73e2edafcfcea82ef884d",
    GPS + "edge-win.json": "a724a0584761175d5b2037699254066eda469c111e84f315a270b551394b8ace",
    GPS + "emergency-mac.json": "75aa2c79faa115dba0bbb7d2799d3b13c0afd7b83d3a4c6d506528b84a755bbc",
    GPS + "emergency-win.json": "833440b87e1cb7d17f6256737a8dbf678642a3f0c01692b2a1da9bc8c10a36ca",
    GPS + "field-mac.json": "28eaacda0038726e57510c42cb4e411320f8fdd59132282eda0013925e89cd8e",
    GPS + "field-win.json": "62fa418ac75dd773678abdcb7f26fe4e95bb779a81c0002b8005a40e10544c78",
    GPS + "ipad-field.json": "3105144dc6979e858580e630259e02aab3c61efa65ebeb20c0f907f76dc068df",
    GPS + "ipad-recovery.json": "7a52b8a0f6e6af982328508f3326ca56b11dfe825d6199431fa4c2f505a79d87",
    GPS + "iphone-field.json": "57c171b9a5d15e4798d423851158e0dffd0587dec8795b5bcc33270f537f24ba",
    GPS + "iphone-recovery.json": "5c485c67530a7a7cbcbc5da34c56e50dbc98ce2e0f48fdba3650961a0ff3385b",
    GPS + "mac-restore-incomplete.json": "80aceccad033ac2ed0e0bb45094ab66003bc37b1e98e69c6c3096b8c04f64e32",
    GPS + "provenance.json": "e14484d0f712fc1cc8cad39e1cc74a632434aca35873e142cd19087e443b29f6",
    GPS + "REPORT.md": "6871ac5d56bb19bbcbecf0f6a8a4e8532b0ee84d76d1791d77f322b535ba71ec",
    GPS + "restore-mac.json": "0bbb83260707c0c3e5a770b57b486e5e88aa39e978ef573ad172ec77106cb850",
    GPS + "restore-win.json": "38513ebb0025b608dead89318e66aa8934c6ea741578ab9c69c606f1ad9a0365",
    GPS + "REVIEW.md": "41614c88289a00cbe10966cc65eae44b0c932a3470edfd66b8a491deb6c909b2",
    GPS + "tls-mac.json": "b406ff71d7e4dc92dd4359d692b66aed7f59e6d1f1d96f964d4cfe971207a532",
    GPS + "webkit-337e.json": "ad758daff4a8b1acc2eae11c840867ceb697ef7203ce760006d8962016e93641",
    GPS + "webkit-mac.json": "728f210fa4393f884de4527b609660b843ad0b860fba4ef345f288d418403b18",
    MAIN + "integration.json": "ab5e0dcef7e8863ba36891c061b0f35d063e25dbb2c7f72b6a80dcf5c90decc5",
    MAIN + "publisher-mac.json": "a019e1c60b7d6b454e3d8c510a1d804df7658dd984ba44df8d4ce8ea034963d1",
    MAIN + "recovery-mac.json": "a6877007a8a447c4e6e594b5d6d1935db4ee303dcef9b7089bd51aa22584fafd",
    MAIN + "REPORT.md": "393545188e270c8706b3b2d48c9ed836fc5e28729206d1282aee994fde346ac5",
    MAIN + "slow-mac.json": "c812f3027e30a4f2e2f010ab9eecaef13d9d484dc38807b66399813e16da8cad",
}
REQUIRED_SIGNED_FILES = {**prior.REQUIRED_SIGNED_FILES, **PINNED}

# Zero-based line in 344, number replaced, number inserted in 345.
SPANS = ((27322, 2, 2), (27325, 1, 1), (111653, 0, 7), (112174, 1, 1))


def require_identity(target, baseline, decision):
    m.require(type(target) is m.Identity and type(baseline) is m.Identity,
              "release identity types")
    target.validate()
    baseline.validate()
    m.require(baseline in (BASELINE, EMERGENCY) and target == FIRST,
              "first release must be exact Build345 over migrated Build337")
    m.require(type(decision) is dict and decision.get("evidence_commit") == EVIDENCE_COMMIT
              and type(decision.get("evidence_files")) is dict
              and decision["evidence_files"] == REQUIRED_SIGNED_FILES,
              "signed Build345 evidence pins missing or changed")


def verify_delta(previous, current):
    m.Snapshot(prior.FIRST, previous).validate()
    m.Snapshot(FIRST, current).validate()
    old, restored = previous.split(b"\n"), current.split(b"\n")
    for start, removed, added in SPANS:
        was = old[start:start + removed]
        now = restored[start:start + added]
        m.require(len(was) == removed and len(now) == added and was != now, "delta span")
        restored[start:start + added] = was
    m.require(b"\n".join(restored) == previous, "345 to 344 reverse mismatch")
    m.require(all(current.count(token) == 1 for token in (
        b'const APP_BUILD_ID = "GIS-GPS-RECOVERY-A";', b"const APP_BUILD_NUM = 345;",
        b'for(const button of [$("gpsRetry"),$("gpsRecover")]){',
        b'if(button.parentElement!==hud)hud.insertBefore(button,$("gpsHudHint"));',
        b'<div id="gpsJournalActions" class="gps-row">',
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
        "345 GPS, ownership and offline controls")


def check_edge(row, platform):
    m.require((row["source"], row["sha256"], row["platform"]) == (SOURCE, SHA, platform)
              and row["status"] == "PASS_SCOPED" and row["profileRemoved"] is True
              and row["baseline"] == BASELINE.source_commit and row["documents"] == 19
              and row["errors"] == row["refused"] == 0 and not any(row["baselineStubs"].values())
              and len(set(row["tests"])) == 16
              and row["physicalDevice"] is row["releaseAuthorized"] is False, "345 Edge coverage")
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
              "345 rollback erasure, data or network finding")
    return row["tests"]


def check_consent(row, platform):
    m.require((row["source"], row["sha256"], row["bytes"], row["os"]) == (SOURCE, SHA, SIZE, platform)
              and row["status"] == "PASS_SCOPED" and row["profileRemoved"] is True
              and len(set(row["cases"])) == 11 and row["documents"] == 7 and row["errors"] == []
              and row["realProviderTransfers"] == row["blocked"] == 0, "345 network consent")
    return row["cases"]


def check_emergency(rows, platform):
    m.require(set(rows) == {"consent", "new-337", "new-345", "offline", "online", "strict"},
              "emergency cases")
    for name, row in rows.items():
        m.require(row["status"] == "PASS_SCOPED" and row["profileRemoved"] is True
                  and not row["errors"] and not row.get("refused")
                  and row["releaseAuthorized"] is False, "emergency scope")
        if name == "consent":
            m.require(row["source"] == EMERGENCY.source_commit and row["sha256"] == EMERGENCY.sha256
                      and row["os"] == platform and len(set(row["cases"])) == 11
                      and row["realProviderTransfers"] == row["blocked"] == 0, "337E consent")
            continue
        boot = row["atBoot"]
        m.require((row["source"], row["sha256"], row["platform"]) == (SOURCE, SHA, platform)
                  and row["emergencySource"] == EMERGENCY.source_commit
                  and row["emergencySha256"] == EMERGENCY.sha256 and row["experimental"] is False
                  and not any(row["baselineStubs"].values()) and not row["escaped"]
                  and boot["badgeForced"] is True and boot["online"] is False
                  and boot["sensorCalls"] == boot["violations"] == 0 and not boot["blocked"]
                  and (len(row["tests"]), row["documents"], row["finalDocument"]) ==
                  ((2, 1, "337E") if name == "new-337" else (6, 4, 345)), "337E offline recovery")


def check_simulator(row, device, case):
    m.require(row["source"] == SOURCE and row["sha256"] == SHA and row["inputMain"] == PARENT
              and row["scenario"] == case + "-345" and row["build"] == 345
              and row["status"] == "PASS_SCOPED" and row["stage"] == "finished"
              and row["physicalDevice"] is row["installAuthorized"] is row["releaseAuthorized"] is False
              and row["tempRemoved"] is row["disposableSimulatorRemoved"] is True
              and row["launches"] == row["documents"] == 3 and not row["journalPauseMismatch"]
              and row["background"] == "watch stopped" and not row.get("labOnly"), "simulator scope")
    observations = row["observations"]
    complete = observations["complete"]
    m.require(complete["recorder"] == "paused" and complete["samples"] == 2, "suspended GPS")
    if case == "recovery":
        m.require(not row["unreachable"] and observations["partial"]["confirmation"] ==
                  {"approvedPaused": True, "cancelKeptDraft": True, "prompts": 2},
                  "recovery control unavailable")
        if device == "iphone":
            m.require(complete["retryCheck"] == {"aborted": 1, "retried": True, "stopped": True},
                      "compact retry")


def check_receipts(files):
    m.require(set(files) == set(PINNED) and all(m.sha(files[k]) == v for k, v in PINNED.items()),
              "Build345 receipt set or digest")
    review, report = files[GPS + "REVIEW.md"], files[GPS + "REPORT.md"]
    m.require(SOURCE.encode() in report and SHA.encode() in report
              and b"EXTERNAL_REVIEW_POST_HOC_PENDING" in review and b"PASS_SCOPED" in review
              and MERGE.encode() in files[MAIN + "REPORT.md"], "345 scoped review")
    source = p.decoded(files[GPS + "provenance.json"])
    link = p.decoded(files[MAIN + "integration.json"])
    m.require(source["identity"] == asdict(FIRST) and source["parent"] == PARENT
              and source["input_sha256"] == prior.SHA and source["checked_exact_reverse"] is True
              and source["files"] == [m.RUNTIME] and source["live_build"] == 337
              and source["installed"] is source["release_authorized"] is False
              and source["changes_zero_based_344"] == [list(span) for span in SPANS]
              and source["emergency"] == asdict(EMERGENCY) and source["emergency_only"] is True
              and source["from_original"] == BASELINE.source_commit and source["simulators_remaining"] == 0
              and source["emergency_in_production"] is source["phone_physical"] is False
              and link["recovery_mac_sha256"] == PINNED[MAIN + "recovery-mac.json"]
              and link["input"]["main"] == BEFORE and link["input"]["source"] == SOURCE
              and link["raw"]["git_equal"] is True and link["raw"]["sha256"] == SHA
              and link["raw"]["status"] == 200 and link["raw"]["size_bytes"] == SIZE
              and link["integration"]["merge"] == MERGE and link["integration"]["parents"] == [BEFORE, SOURCE]
              and link["publisher_mac_sha256"] == PINNED[MAIN + "publisher-mac.json"]
              and link["slow_mac_sha256"] == PINNED[MAIN + "slow-mac.json"]
              and link["production_authorized"] is link["live_changed"] is link["production_rule_changed"] is False,
              "345 Git and packet provenance")
    for name, check in (("edge", check_edge), ("restore", check_restore), ("consent", check_consent)):
        m.require(check(p.decoded(files[GPS + name + "-win.json"]), "win32")
                  == check(p.decoded(files[GPS + name + "-mac.json"]), "darwin"), name + " platforms disagree")
    for suffix, platform in (("win", "win32"), ("mac", "darwin")):
        check_emergency(p.decoded(files[GPS + "emergency-" + suffix + ".json"]), platform)
        for suite, count in (("field", 11), ("compact", 8)):
            row = p.decoded(files[GPS + suite + "-" + suffix + ".json"])
            m.require((row["source"], row["sha256"], row["platform"]) == (SOURCE, SHA, platform)
                      and row["profileRemoved"] is True and row["status"] == "PASS_SCOPED"
                      and not row["errors"] and not row.get("refused") and not row.get("releaseAuthorized")
                      and len(set(row["tests"])) == count, "compact and field tests")
    for device in ("iphone", "ipad"):
        for case in ("field", "recovery"):
            check_simulator(p.decoded(files[GPS + device + "-" + case + ".json"]), device, case)
    rescue = p.decoded(files[GPS + "webkit-337e.json"])
    m.require(rescue["sha256"] == SHA and rescue["source"] == SOURCE
              and rescue["emergencySha256"] == EMERGENCY.sha256
              and rescue["emergencySource"] == EMERGENCY.source_commit and not rescue["experimental"]
              and rescue["sequence"] == ["345", "345", "337E", "345", "345"]
              and rescue["status"] == "PASS_SCOPED" and len(set(rescue["tests"])) == 12, "337E WebKit")
    wk = p.decoded(files[GPS + "webkit-mac.json"])
    m.require((wk["source"], wk["sha256"], wk["inputMain"]) == (SOURCE, SHA, PARENT)
              and wk["status"] == "PASS_SCOPED" and len(set(wk["tests"])) == 9 and "offscreen" in wk["scope"]
              and wk["baselineSha256"] == BASELINE.sha256 and wk["sequence"] == ["345", "345", "337", "345", "345"]
              and wk["experimental"] is wk["releaseAuthorized"] is wk["physicalDevice"] is False, "345 WebKit reload receipt")
    tls = p.decoded(files[GPS + "tls-mac.json"])
    m.require(tls["identity"] == asdict(FIRST) and tls["input_main"] == PARENT
              and tls["https_get"] == tls["https_head"] == 6 and len(tls["assets"]) == 5
              and tls["credential_refusals"] == 6 and tls["private_routes_denied"] == 5
              and tls["wrong_host_rejected"] and tls["untrusted_tls_rejected"] and tls["post_rejected"]
              and tls["rejected_readers"] == [340, 341, 342, 343, 344]
              and tls["fixture_removed"] is tls["production_preparer_rejected"] is True
              and tls["install_authorized"] is tls["release_authorized"] is False, "345 TLS receipt")
    slow = p.decoded(files[MAIN + "slow-mac.json"])
    response = slow["response"]
    m.require(slow["scope"] == "LOOPBACK_ONLY" and slow["candidate"] == FIRST.build and slow["merge"] == MERGE
              and slow["release_authorized"] is False and slow["fixture_removed"] is True
              and response["sha256"] == SHA and response["decoded"] == SIZE and response["http"] == 200
              and response["slow"] is response["gzip_finished"] is response["complete"] is response["exact"] is True
              and response["verified_tls"] == "TLSv1.3" and response["appended_504"] is False,
              "345 slow transfer")
    lab = p.decoded(files[MAIN + "publisher-mac.json"])
    packet = lab["packet"]
    m.require(lab["status"] == "PASS_SCOPED" and packet["scope"] == "CANDIDATE_PREPARATION_ONLY"
              and lab["merge"] == packet["observed_local_main"] == MERGE
              and all(packet[k] == v for k, v in asdict(FIRST).items())
              and lab["production_first_release_pin"] == 344 and lab["candidate_excluded_by_344_pin"] is True
              and lab["release_authorized"] is lab["install_authorized"] is packet["release_authorized"] is False
              and lab["missing_evidence_refused"] is True and lab["tls_negative_with_positive_control"] and lab["temporary_site_removed"],
              "historical publisher receipt before repin")
    tasks = lab["transactions"]
    m.require([(r["active_build"], r["local_result"], r["build_http_https"]) for r in tasks] == [
        (337, "ROLLED_BACK_VERIFIED", [[337, 200, 200], [345, 200, 0], [337, 200, 200]]),
        (345, "TECHNICAL_RELEASE_VERIFIED", [[337, 200, 200], [345, 200, 200]])]
        and all(r["verified_files"] == 6 and r["backup_337_exact_mode_0600"]
                and r["journal_pending"] is False for r in tasks), "345 local rollback")
    m.require([r["active"] for r in tasks] == [asdict(EMERGENCY), asdict(FIRST)]
              and tasks[0]["stale_approval_refused"] is True
              and all(r["private_rescue_verified"] is True for r in tasks), "337E transaction identity")
    recovery = p.decoded(files[MAIN + "recovery-mac.json"])
    m.require(recovery["commit"] == MERGE and recovery["private_sites_removed"] is True
              and recovery["release_authorized"] is False and recovery["status"] == "PASS_SCOPED"
              and all(len(set(recovery["suites"][suite]["tests"])) == count
                      and recovery["suites"][suite]["summary"][-1] == "OK"
                      for suite, count in (("test_offline_recovery345", 8), ("test_artifact_publisher", 35))),
              "interrupted recovery")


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
    """Historical proof for a later build, never permission to publish 345."""
    for start, end in ((MERGE, EVIDENCE_COMMIT), (EVIDENCE_COMMIT, head),
                       (prior.EVIDENCE_COMMIT, PARENT), (PARENT, BEFORE)):
        prep.git(repo, "merge-base", "--is-ancestor", start, end)
    for commit, parents in ((SOURCE, [PARENT]), (MERGE, [BEFORE, SOURCE])):
        m.require(prep.line(repo, "show", "-s", "--format=%P", commit) == " ".join(parents)
                  and prep.git(repo, "diff", "--no-ext-diff", "--no-renames", "--name-only",
                               "-z", parents[0], commit) == m.RUNTIME.encode() + b"\0",
                  "345 merge and source must be runtime-only")
    for ref, oid in ((PARENT, prior.BLOB), (BEFORE, prior.BLOB), (MERGE, BLOB), (EVIDENCE_COMMIT, BLOB)):
        m.require(prep.git(repo, "ls-tree", "-z", ref, "--", m.RUNTIME) ==
                  f"100644 blob {oid}\t{m.RUNTIME}\0".encode(), "345 lineage")
    previous = history.runtime_at(repo, prior.FIRST, head)
    verify_delta(previous, data)
    historical = prior.verify_history(repo, head, previous)
    files = {path: history.pinned(repo, EVIDENCE_COMMIT, head, path, digest)
             for path, digest in PINNED.items()}
    check_receipts(files)
    original = m.Snapshot(BASELINE, history.runtime_at(repo, BASELINE, head))
    m.require(BASELINE == emergency.ORIGINAL and emergency.reconstruct(original).identity == EMERGENCY,
              "offline recovery recipe")
    return {
        "schema": "TMAR_GIS_BUILD345_EVIDENCE_OBSERVATION_V1",
        "observed_main": head, "candidate": asdict(FIRST), "baseline": asdict(BASELINE),
        "evidence_commit": EVIDENCE_COMMIT, "pinned_evidence": dict(PINNED),
        "emergency": asdict(EMERGENCY), "offline_recovery": "PASS_SCOPED",
        "compact_per_platform": 8, "simulated_phone_tablet": 4, "webkit_emergency": 12,
        "historical_344": historical, "cumulative_reverse_exact": True,
        "edge_gps_per_platform": 16, "webkit_reload_offscreen": 9, "local_recovery_verified": True,
        "rollback_gps_erasure": "PASS_SCOPED", "rollback_data_round_trip": "PASS_SCOPED",
        "edge_restore_per_platform": 17, "edge_consent_per_platform": 11, "slow_loopback_exact": True,
        "fallback_337_policy_mismatch": historical["fallback_337_policy_mismatch"],
        "legacy_tab_overwrite": historical["legacy_tab_overwrite"],
        "hidden_web_gps": historical["hidden_web_gps"],
        "physical_device_qa": False, "external_review": "PENDING_POST_HOC",
        "release_authorized": False, "scope": "PINNED_EXISTING_EVIDENCE_VERIFICATION_ONLY",
    }
