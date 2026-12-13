"""Qualify an exact merged build on one disposable, unprivileged local site.

Use --restore-344 for Build344. Earlier cases require their original checkout.

Run with python3 -E -s -S -B qualify_main341.py in v2 on a clean canonical
main checkout. Only GitHub and loopback. No server credentials, installation,
production approvals, active endpoint requests or changes to the working tree.
"""
from contextlib import ExitStack
from dataclasses import asdict
from datetime import datetime, timezone
import io
import json
import os
from pathlib import Path
import ssl
import stat
import sys
import tempfile

from origin import LabServer, PINS, model as m, static
from test_origin import contexts, running
from test_transaction import reader
from test341_lab import CANDIDATE, WRITER
from test_gps_start343 import CASE as GPS_START
from test_gps_start344 import CASE as GPS_ROLLBACK
from test_v2_local import site
from prepare_v2_local import REPO, snapshot, verify, write_new
import prepare_artifact as prep
import artifact_publisher as pub
from release_authority import first
from fixture_approval import FixtureApprovalReader
from git_authority import GitAuthority
from release_intake import encode_request, submit

MERGE = "1944cb28520ed9621d4c1b1fba468d2259cdd626"
BEFORE = "7f37db2b80ec24defbfa9c471ae4fea35d3800e9"


WRITER_MERGE = "fda5c765e6bd262914053a903eb5afb276404697"
WRITER_BEFORE = "43f5b907d161b7e73f5e0a97bb1b991ce452c619"


GPS_MERGE = "6a441bb860cbe7ab13ea4360b4eaeaca444eb3c7"
GPS_BEFORE = "90f724849965930e24c9991606904358c568dce7"
ROLLBACK_MERGE = "ced45ee71b58bb18e53f60d1453e392821214bab"
ROLLBACK_BEFORE = "cb139fd92deb8f3c5c72c0ca457e250b27d44c15"


def qualify_source(authority, head, candidate, merge, before):
    m.require(prep.line(REPO, "status", "--porcelain") == "", "dirty checkout")
    m.require(prep.line(REPO, "show", "-s", "--format=%P", merge)
              == before + " " + candidate.source_commit, "unknown integration")
    prep.git(REPO, "merge-base", "--is-ancestor", merge, head)
    m.require(prep.line(REPO, "diff", "--name-only", before, merge) == m.RUNTIME,
              "runtime-only merge expected")
    m.require(all(prep.line(REPO, "rev-parse", ref + ":" + m.RUNTIME) == candidate.git_blob_oid
                  for ref in (candidate.source_commit, merge, head)), "merged payload drift")
    if candidate in (WRITER.identity, GPS_START.identity, GPS_ROLLBACK.identity):
        case = next(c for c in (WRITER, GPS_START, GPS_ROLLBACK) if c.identity == candidate)
        m.require(prep.line(REPO, "merge-base", "--all", before, candidate.source_commit)
                  == case.base and
                  prep.line(REPO, "show", "-s", "--format=%P", candidate.source_commit)
                  == case.base and
                  prep.line(REPO, "diff", "--name-only", case.base, candidate.source_commit)
                  == m.RUNTIME and
                  prep.line(REPO, "rev-parse", before + ":" + m.RUNTIME)
                  == case.base_blob, "candidate ancestry")
    spec = json.loads((REPO / "docs/hosting/gis-runtime-artifact/production-candidate/MANIFEST.json")
                      .read_bytes())
    pin = spec["first_release"]
    old = snapshot(m.Identity(**spec["baseline"]))
    m.require(spec["production_authorized"] is pin["authorization"] is False
              and spec["phase2_transition"]["release_hold"] is True
              and old.identity == first.BASELINE and old.identity.build == 337
              and all(pin[k] == v for k, v in asdict(first.FIRST).items())
              and pin["evidence_commit"] == first.EVIDENCE_COMMIT, "release policy drift")
    evidence_pins = {"evidence_commit": pin["evidence_commit"],
                     "evidence_files": dict(first.REQUIRED_SIGNED_FILES)}
    first.require_identity(first.FIRST, old.identity, evidence_pins)
    # Never use the local transaction to relax the current release rule.
    m.require(candidate == first.FIRST or
              (candidate == GPS_START.identity and first.FIRST == WRITER.identity) or
              (candidate == GPS_ROLLBACK.identity and first.FIRST == GPS_START.identity),
              "unexpected combination of trial and release rule")
    for other in (CANDIDATE, WRITER.identity, GPS_START.identity, GPS_ROLLBACK.identity):
        if other == first.FIRST:
            continue
        try:
            first.require_identity(other, old.identity, evidence_pins)
        except m.Stop as error:
            m.require(str(error) == f"first release must be exact Build{first.FIRST.build} over migrated Build337",
                      "unrelated identity failure")
        else:
            raise m.Stop("unselected build passed the first release rule")
    try:
        first.require_identity(first.FIRST, old.identity, {})
    except m.Stop as error:
        m.require(str(error) == f"signed Build{first.FIRST.build} evidence pins missing or changed",
                  "unrelated gate failure")
    else:
        raise m.Stop("missing signed evidence accepted")
    assets = {}
    for route, pin in PINS.items():
        name = route[1:]
        data = prep.git(REPO, "show", old.identity.source_commit + ":" + name)
        m.require(m.sha(data) == pin and
                  all(prep.git(REPO, "show", ref + ":" + name) == data
                      for ref in (candidate.source_commit, head)), "changed fixed file")
        assets[route] = data
    m.require(set(assets) == set(static.ASSETS) and len(assets) == 5, "unexpected surface")
    m.require(authority.fresh_main() == head, "source changed")
    return old, assets


def local_run(old, assets, authority, packet, payload, candidate):
    # This record exists only inside the private per-test directory. The
    # first-release identity check above cannot authorize this fixture.
    with ExitStack() as stack:
        root, port = stack.enter_context(site(old, assets))
        private = root / "private"
        public = root / "public"
        files = static.StaticFiles(public, os.geteuid())
        stack.callback(files.close)
        with tempfile.TemporaryDirectory() as temp:
            trust, tls = contexts(Path(temp))
        valid = reader(trust)
        untrusted = reader(ssl.SSLContext(ssl.PROTOCOL_TLS_CLIENT))
        listener = stack.enter_context(running(LabServer(files, tls)))
        http = f"http://127.0.0.1:{port}" + static.RUNTIME_PATH
        https = "https://" + listener.authority + "/gis"
        log = []
        reject = True

        def ready(snap):
            i = snap.identity
            fail = reject and i == candidate
            h = valid._get(http, i)
            s = (untrusted if fail else valid)._get(https, i)
            expected = (200, True, i.sha256, i.size_bytes)
            m.require((h.status, h.verified_url, h.sha256, h.size_bytes) == expected, "HTTP proof")
            if fail:
                # Same listener and identical bytes with the correct CA prove
                # that a dead server did not cause the injected negative result.
                check = valid._get(https, i)
                m.require((check.status, check.verified_url, check.sha256, check.size_bytes)
                          == expected, "TLS control")
                m.require((s.status, s.verified_url, s.sha256, s.size_bytes)
                          == (0, False, "", 0), "unexpected TLS acceptance")
            else:
                m.require((s.status, s.verified_url, s.sha256, s.size_bytes) == expected,
                          "HTTPS proof")
            log.append([i.build, h.status, s.status])
            both = h.verified_url and s.verified_url
            return m.EndpointProof(h.status, s.status, h.sha256, s.sha256,
                                   h.size_bytes, s.size_bytes, both, both)

        evidence = pub.encoded({"TEST_ONLY": True, "source": candidate.source_commit})
        fixture = m.Approval(candidate, old.identity, "PASS_SCOPED",
                             "GPT_SUBSTITUTE_PASS_SCOPED", "loopback-fixture-only",
                             m.sha(evidence), True)
        write_new(private / pub.EVIDENCE, evidence, 0o600)
        write_new(private / pub.APPROVAL, pub.encoded(asdict(fixture)), 0o600)
        publisher = pub.Publisher(root, authority, ready, FixtureApprovalReader(private))
        target = m.candidate_identity(packet, payload)
        wire = encode_request(packet, payload)
        receipts = []
        for reject in (True, False):
            log.clear()
            result = submit(publisher, io.BytesIO(wire))
            expected = old if reject else target
            sequence = [[337, 200, 200], [candidate.build, 200, 0 if reject else 200]]
            if reject:
                sequence.append([337, 200, 200])
            m.require(result == ("ROLLED_BACK_VERIFIED" if reject else "TECHNICAL_RELEASE_VERIFIED")
                      and log == sequence, "transition mismatch")
            verify(public, expected, assets)
            backup = private / ("backup-" + old.identity.sha256 + ".html")
            st = backup.lstat()
            m.require(stat.S_ISREG(st.st_mode) and stat.S_IMODE(st.st_mode) == 0o600
                      and st.st_uid == os.geteuid() and st.st_nlink == 1
                      and backup.read_bytes() == old.content, "unsafe or different backup")
            m.require(json.loads((private / pub.STATE).read_bytes()) == asdict(expected.identity)
                      and not (private / pub.JOURNAL).exists(), "transaction not reconciled")
            receipts.append({"local_result": result, "build_http_https": list(log),
                             "verified_files": 6, "backup_337_exact_mode_0600": True,
                             "active_build": expected.identity.build, "journal_pending": False})
    m.require(not root.exists(), "temporary site cleanup")
    return receipts


def main():
    m.require(os.geteuid() != 0, "ordinary local account only")
    cases = {(): (CANDIDATE, MERGE, BEFORE),
             ("--profile-342",): (WRITER.identity, WRITER_MERGE, WRITER_BEFORE),
             ("--gps-start-343",): (GPS_START.identity, GPS_MERGE, GPS_BEFORE),
             ("--restore-344",): (GPS_ROLLBACK.identity, ROLLBACK_MERGE, ROLLBACK_BEFORE)}
    mode = tuple(sys.argv[1:])
    m.require(mode in cases, "unknown trial")
    candidate, merge, before = cases[mode]
    start = datetime.now(timezone.utc).isoformat()
    authority = GitAuthority(REPO)
    head = authority.fresh_main()
    old, assets = qualify_source(authority, head, candidate, merge, before)
    with tempfile.TemporaryDirectory() as temp:
        folder, packet = prep.prepare(REPO, candidate.source_commit, head, candidate.git_blob_oid,
                                      candidate.sha256, candidate.size_bytes, candidate.build,
                                      candidate.block_id, Path(temp))
        m.require(stat.S_IMODE(folder.stat().st_mode) == 0o700, "packet privacy")
        payload = (folder / m.RUNTIME).read_bytes()
        m.require(m.candidate_identity(packet, payload).identity == candidate
                  and packet["scope"] == "CANDIDATE_PREPARATION_ONLY"
                  and packet["release_authorized"] is False
                  and packet["observed_local_main"] == head
                  and payload == prep.git(REPO, "show", merge + ":" + m.RUNTIME),
                  "packet binding")
        receipts = local_run(old, assets, authority, packet, payload, candidate)
        prep.verify_packet(folder, packet)
    m.require(not folder.exists() and authority.fresh_main() == head and
              prep.line(REPO, "status", "--porcelain") == "", "final state")
    print(json.dumps({"scope": "LOCAL DISPOSABLE SITE / fixture approval / no production authority",
                      "status": "PASS_SCOPED", "start": start,
                      "end": datetime.now(timezone.utc).isoformat(), "merge": merge,
                      "prior_341_excluded": True,
                      "candidate_excluded_by_342_pin": candidate == GPS_START.identity and first.FIRST == WRITER.identity,
                      "prior_342_excluded": first.FIRST in (GPS_START.identity, GPS_ROLLBACK.identity),
                      "prior_343_excluded": first.FIRST == GPS_ROLLBACK.identity,
                      "candidate_excluded_by_343_pin": candidate == GPS_ROLLBACK.identity and first.FIRST == GPS_START.identity,
                      "packet": packet, "production_first_release_pin": first.FIRST.build,
                      "missing_evidence_refused": True, "install_authorized": False,
                      "release_authorized": False, "tls_negative_with_positive_control": True,
                      "temporary_site_removed": True, "transactions": receipts}, indent=2))


if __name__ == "__main__":
    main()
