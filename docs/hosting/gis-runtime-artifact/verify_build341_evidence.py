"""Read-only proof for the first release after the exact Build337 migration.

Bind the reviewed 339 -> 341 delta and its merge to canonical main. A scoped
receipt, including the known 337 recovery limitation, is never a permit.
"""
from dataclasses import asdict
from pathlib import Path

import artifact_publisher as p
import git_authority as a
import prepare_artifact as prep
import publication_model as m
import verify_build339_evidence as prior

BASELINE = prior.BASELINE
PARENT = "1bb37c5520874126e9f01e4ea7b1231e7c9fe845"
BEFORE = "7f37db2b80ec24defbfa9c471ae4fea35d3800e9"
SOURCE = "834dd3f4a20f3c63f3a6ba1434c7b9b30854f640"
MERGE = "1944cb28520ed9621d4c1b1fba468d2259cdd626"
BLOB = "af89071bb5dcd35b7c2016a49b9f118c73432c16"
SHA = "d4c3692e985c2f7248d32e9817048249a7c68979715ae29fbf04b0cfb545118b"
SIZE = 11563702
FIRST = m.Identity(SOURCE, BLOB, SHA, SIZE, 341, "GIS-V2-NET-CONSENT-A")
EVIDENCE_COMMIT = "bcd4df0d09ccbd4011506d0181fc71c1db57224c"
PREFIX = "docs/orchestrator/evidence/2026-12-12-gis-v2-"
PINNED = {
    "consent/edge-mac.json": "4b8543d34e1e66572ec2042fe500932ee4f4b207254fd95396b85d2db37bb277",
    "consent/edge-win.json": "dc67aa8e77c717f74c4de2c675b35cbe0c6c2457bcb748f4c49a7f4ca10a8714",
    "consent/tls-mac.json": "b137dc97d52677ea68f0b05a65d29bbe6192db0edad94067c380d2df7e48a943",
    "consent/REVIEW.md": "135c53790488ea9466a0e737ebc5dd1acc386abf469e6ce4fedab64e742d9309",
    "consent/REPORT.md": "18d1a6256888ecf0d396b6eafbd8f30e69438fde34777f8c9ac41f843bb704dd",
    "single/single-win.json": "080a7b364b48e7fd72d26d9cf846c2c73d818ab94182e7e8394e8ebe1eb78566",
    "single/webkit-visible.json": "5e1ed414db082f686bb4fc6807b92489c013221dac730fbdbcf1f4658bed9d13",
    "single/field-win.json": "0f038c30bb602e48e910a87198be5b074c2a045045554c17d6d70c69da46e609",
    "single/FALLBACK.md": "de86f3c07911236ac4c85e4a0f0567720ef446d5e8c2cf504cb29af48017f7de",
    "single/fallback-win.json": "d258421aeabdaa3d7a9c5c4870858dfd2e646e4c90a270d77e3e291d04a4ae8e",
    "single/WEBKIT.md": "85fbb3818860cf61f3470560c368f545978fc46982fb4596ca511d8bac32c5dc",
    "single/REPORT.md": "b8042627da95f1e1e84da43f8de3ef4cf07edcf7fcda5feaca60f1ebf7c41aa8",
    "single/FIELD.md": "be7082bad206e63ded09dcd6b6016a0fb0213e5a5b39db4e39a916779faf3307",
    "main-341/publisher-mac.json": "2ba222e5eac07b11f43f7be8fd2d7b95982044ea80b4db9418b20d8a9d1413ae",
    "main-341/REPORT.md": "882dceb0aace82ff5bac8a993d030ce2a033e39dca362d9f86acba1e90a76410",
}
# Keep all six previously mandatory digests in the signed decision as well.
REQUIRED_SIGNED_FILES = {
    **prior.REQUIRED_SIGNED_FILES,
    **{PREFIX + name: digest for name, digest in PINNED.items()},
}

# Exact zero-context spans in the two immutable blobs. Each triple gives
# the zero-based 339 line offset, removed lines and inserted 341 lines.
SPANS = (
    (7, 0, 1), (13, 1, 0), (13909, 1, 1), (19955, 1, 3),
    (25650, 1, 3), (27177, 2, 2), (27180, 1, 1), (29618, 1, 1),
    (79994, 1, 1), (83404, 0, 18), (83857, 5, 1), (83886, 7, 1),
    (106136, 0, 1), (106145, 1, 1), (106148, 0, 2), (106157, 0, 1),
    (106161, 1, 2), (108972, 1, 1),
)


def require_identity(target, baseline, decision):
    m.require(type(target) is m.Identity and type(baseline) is m.Identity,
              "release identity types")
    target.validate()
    baseline.validate()
    m.require(baseline == BASELINE and target == FIRST,
              "first release must be exact Build341 over migrated Build337")
    m.require(type(decision) is dict and decision.get("evidence_commit") == EVIDENCE_COMMIT
              and type(decision.get("evidence_files")) is dict
              and all(decision["evidence_files"].get(path) == digest
                      for path, digest in REQUIRED_SIGNED_FILES.items()),
              "signed Build341 evidence pins missing or changed")


def verify_delta(previous, current):
    m.Snapshot(prior.FIRST, previous).validate()
    m.Snapshot(FIRST, current).validate()
    old, restored = previous.split(b"\n"), current.split(b"\n")
    # Walk forward in 339 coordinates. Every restored prefix has the old
    # length, so a later replacement cannot mask a shift or unrelated edit.
    for start, removed, added in SPANS:
        was = old[start:start + removed]
        now = restored[start:start + added]
        m.require(len(was) == removed and len(now) == added and was != now, "delta span")
        restored[start:start + added] = was
    m.require(b"\n".join(restored) == previous, "341 to 339 reverse mismatch")
    m.require(all(current.count(token) == 1 for token in (
        b'const APP_BUILD_ID = "GIS-V2-NET-CONSENT-A";', b"const APP_BUILD_NUM = 341;",
        b"async function setSessionOffline(offline, event){",
        b"if (!event.isTrusted || offline === state.forceOffline) return;"))
        and b"@import url('https://fonts.googleapis.com/" not in current, "341 consent delta")


def check_receipts(files):
    m.require(set(files) == set(PINNED) and all(m.sha(files[k]) == v for k, v in PINNED.items()),
              "Build341 receipt set or digest")
    review = files["consent/REVIEW.md"]
    m.require(SOURCE.encode() in review and SHA.encode() in review
              and b"REVIEW ESTERNA POST-HOC PENDING" in review, "scoped review")
    cases = None
    for system, name in (("win32", "win"), ("darwin", "mac")):
        edge = p.decoded(files[f"consent/edge-{name}.json"])
        m.require(edge["os"] == system and edge["status"] == "PASS_SCOPED"
                  and (edge["source"], edge["sha256"], edge["bytes"]) == (SOURCE, SHA, SIZE)
                  and edge["errors"] == [] and edge["blocked"] == edge["realProviderTransfers"] == 0
                  and len(set(edge["cases"])) == len(edge["cases"]) == 12
                  and (cases is None or edge["cases"] == cases), "Edge consent receipt")
        cases = edge["cases"]
    tls = p.decoded(files["consent/tls-mac.json"])
    m.require(tls["identity"] == asdict(FIRST) and tls["https_get"] == tls["https_head"] == 6
              and tls["wrong_host_rejected"] and tls["untrusted_tls_rejected"]
              and tls["install_authorized"] is tls["release_authorized"] is False, "TLS receipt")
    webkit = p.decoded(files["single/webkit-visible.json"])
    m.require(webkit["build"] == FIRST.build and webkit["status"] == "PASS_SCOPED"
              and [t["width"] for t in webkit["tests"]] == [1024, 390]
              and all(t["visibility"] == "visible" and t["pass"] and t["offline"]
                      and t["gps"] == t["heading"] == t["errors"] == 0
                      for t in webkit["tests"]), "visible WebKit receipt")
    single = p.decoded(files["single/single-win.json"])
    field = p.decoded(files["single/field-win.json"])
    finding = p.decoded(files["single/fallback-win.json"])
    m.require(all(row["source"] == SOURCE and row["status"] == "PASS_SCOPED"
                  and row["errors"] == 0 and len(row["tests"]) == 9 for row in (single, field))
              and single["baseline"] == BASELINE.source_commit and single["finalBuild"] == 337
              and field["physicalDevice"] is False and field["hiddenState"] == "paused"
              and finding["source"] == SOURCE and finding["status"] == "FINDING"
              and finding["policyMismatch"] is True and finding["finalBuild"] == 337,
              "local data or recovery limitation receipt")
    lab = p.decoded(files["main-341/publisher-mac.json"])
    packet = lab["packet"]
    m.require(lab["status"] == "PASS_SCOPED" and lab["merge"] == packet["observed_local_main"] == MERGE
              and all(packet[k] == v for k, v in asdict(FIRST).items())
              and lab["production_first_release_pin"] == 339 and lab["production_identity_341_refused"]
              and lab["release_authorized"] is lab["install_authorized"] is packet["release_authorized"] is False
              and lab["tls_negative_with_positive_control"] and lab["temporary_site_removed"],
              "historical publisher receipt before repin")
    transactions = lab["transactions"]
    m.require([(t["local_result"], t["build_http_https"]) for t in transactions] == [
        ("ROLLED_BACK_VERIFIED", [[337, 200, 200], [341, 200, 0], [337, 200, 200]]),
        ("TECHNICAL_RELEASE_VERIFIED", [[337, 200, 200], [341, 200, 200]])]
        and all(t["verified_files"] == 6 and t["backup_337_exact_mode_0600"]
                and t["journal_pending"] is False for t in transactions), "local recovery receipt")


def verify(checkout, head):
    repo = Path(checkout).resolve(strict=True)
    authority = a.GitAuthority(repo)
    m.require(m.hexid(head, 40) and authority.fresh_main() == head, "source cache stale")
    data, packet = prep.candidate(repo, SOURCE, head, BLOB, SHA, SIZE, FIRST.build, FIRST.block_id)
    m.require(m.candidate_identity(packet, data).identity == FIRST, "candidate identity")
    result = verify_history(repo, head, data)
    m.require(authority.fresh_main() == head
              and prep.line(repo, "rev-parse", "HEAD") == head
              and prep.line(repo, "rev-parse", "refs/remotes/origin/main") == head, "HEAD drift")
    return result


def verify_history(repo, head, data):
    """Validate historical Build341 without treating it as the current main."""
    prep.git(repo, "merge-base", "--is-ancestor", MERGE, EVIDENCE_COMMIT)
    prep.git(repo, "merge-base", "--is-ancestor", EVIDENCE_COMMIT, head)
    prep.git(repo, "merge-base", "--is-ancestor", prior.SOURCE, PARENT)
    for commit, parents in ((SOURCE, [PARENT]), (MERGE, [BEFORE, SOURCE])):
        m.require(prep.line(repo, "show", "-s", "--format=%P", commit) == " ".join(parents)
                  and prep.git(repo, "diff", "--no-ext-diff", "--no-renames", "--name-only",
                               "-z", parents[0], commit) == m.RUNTIME.encode() + b"\0",
                  "expected runtime-only change and exact parents")
    for ref, oid in ((PARENT, prior.BLOB), (BEFORE, prior.BLOB), (MERGE, BLOB)):
        m.require(prep.git(repo, "ls-tree", "-z", ref, "--", m.RUNTIME) ==
                  f"100644 blob {oid}\t{m.RUNTIME}\0".encode(), "runtime lineage")
    previous = prior.runtime_at(repo, prior.FIRST, head)
    verify_delta(previous, data)
    historical = prior.verify_history(repo, head, previous)
    files = {name: prior.pinned(repo, EVIDENCE_COMMIT, head, PREFIX + name, digest)
             for name, digest in PINNED.items()}
    check_receipts(files)
    return {
        "schema": "TMAR_GIS_BUILD341_EVIDENCE_OBSERVATION_V1",
        "observed_main": head, "candidate": asdict(FIRST), "baseline": asdict(BASELINE),
        "evidence_commit": EVIDENCE_COMMIT, "pinned_evidence": dict(PINNED),
        "historical_339": historical, "cumulative_reverse_exact": True,
        "edge_consent_per_platform": 12, "visible_webkit": 2, "local_recovery_verified": True,
        "fallback_337_policy_mismatch": "FINDING", "hidden_web_gps": "paused",
        "external_review": "PENDING_POST_HOC", "release_authorized": False,
        "scope": "PINNED_EXISTING_EVIDENCE_VERIFICATION_ONLY",
    }
