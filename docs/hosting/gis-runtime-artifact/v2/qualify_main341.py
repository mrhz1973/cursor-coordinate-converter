"""Qualify the merged 341 on one disposable, unprivileged local site.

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
import tempfile

from origin import LabServer, PINS, model as m, static
from test_origin import contexts, running
from test_transaction import reader
from test341_lab import CANDIDATE
from test_v2_local import site
from prepare_v2_local import REPO, snapshot, verify, write_new
import prepare_artifact as prep
import artifact_publisher as pub
import verify_build341_evidence as first
from fixture_approval import FixtureApprovalReader
from git_authority import GitAuthority
from release_intake import encode_request, submit

MERGE = "1944cb28520ed9621d4c1b1fba468d2259cdd626"
BEFORE = "7f37db2b80ec24defbfa9c471ae4fea35d3800e9"


def qualify_source(authority, head):
    m.require(prep.line(REPO, "status", "--porcelain") == "", "dirty checkout")
    m.require(prep.line(REPO, "show", "-s", "--format=%P", MERGE)
              == BEFORE + " " + CANDIDATE.source_commit, "unknown integration")
    prep.git(REPO, "merge-base", "--is-ancestor", MERGE, head)
    m.require(prep.line(REPO, "diff", "--name-only", BEFORE, MERGE) == m.RUNTIME,
              "runtime-only merge expected")
    spec = json.loads((REPO / "docs/hosting/gis-runtime-artifact/production-candidate/MANIFEST.json")
                      .read_bytes())
    pin = spec["first_release"]
    old = snapshot(m.Identity(**spec["baseline"]))
    m.require(spec["production_authorized"] is pin["authorization"] is False
              and spec["phase2_transition"]["release_hold"] is True
              and old.identity == first.BASELINE and old.identity.build == 337
              and all(pin[k] == v for k, v in asdict(CANDIDATE).items())
              and pin["evidence_commit"] == first.EVIDENCE_COMMIT, "release policy drift")
    first.require_identity(CANDIDATE, old.identity, {
        "evidence_commit": pin["evidence_commit"],
        "evidence_files": dict(first.REQUIRED_SIGNED_FILES),
    })
    try:
        first.require_identity(CANDIDATE, old.identity, {})
    except m.Stop as error:
        m.require(str(error) == "signed Build341 evidence pins missing or changed",
                  "unrelated gate failure")
    else:
        raise m.Stop("missing signed evidence accepted")
    assets = {}
    for route, pin in PINS.items():
        name = route[1:]
        data = prep.git(REPO, "show", old.identity.source_commit + ":" + name)
        m.require(m.sha(data) == pin and
                  all(prep.git(REPO, "show", ref + ":" + name) == data
                      for ref in (CANDIDATE.source_commit, head)), "changed fixed file")
        assets[route] = data
    m.require(set(assets) == set(static.ASSETS) and len(assets) == 5, "unexpected surface")
    m.require(authority.fresh_main() == head, "source changed")
    return old, assets


def local_run(old, assets, authority, packet, payload):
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
            fail = reject and i == CANDIDATE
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

        evidence = pub.encoded({"TEST_ONLY": True, "source": CANDIDATE.source_commit})
        fixture = m.Approval(CANDIDATE, old.identity, "PASS_SCOPED",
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
            sequence = [[337, 200, 200], [341, 200, 0], [337, 200, 200]] if reject else [
                [337, 200, 200], [341, 200, 200]]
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
    start = datetime.now(timezone.utc).isoformat()
    authority = GitAuthority(REPO)
    head = authority.fresh_main()
    old, assets = qualify_source(authority, head)
    with tempfile.TemporaryDirectory() as temp:
        folder, packet = prep.prepare(REPO, CANDIDATE.source_commit, head, CANDIDATE.git_blob_oid,
                                      CANDIDATE.sha256, CANDIDATE.size_bytes, CANDIDATE.build,
                                      CANDIDATE.block_id, Path(temp))
        m.require(stat.S_IMODE(folder.stat().st_mode) == 0o700, "packet privacy")
        payload = (folder / m.RUNTIME).read_bytes()
        m.require(m.candidate_identity(packet, payload).identity == CANDIDATE, "341 drift")
        receipts = local_run(old, assets, authority, packet, payload)
        prep.verify_packet(folder, packet)
    m.require(not folder.exists() and authority.fresh_main() == head and
              prep.line(REPO, "status", "--porcelain") == "", "final state")
    print(json.dumps({"scope": "LOCAL DISPOSABLE SITE / fixture approval / no production authority",
                      "status": "PASS_SCOPED", "start": start,
                      "end": datetime.now(timezone.utc).isoformat(), "merge": MERGE,
                      "packet": packet, "production_first_release_pin": first.FIRST.build,
                      "missing_evidence_refused": True, "install_authorized": False,
                      "release_authorized": False, "tls_negative_with_positive_control": True,
                      "temporary_site_removed": True, "transactions": receipts}, indent=2))


if __name__ == "__main__":
    main()
