"""Isolated 343 only. Exercise the existing local transport and dispose of the fixture."""
from dataclasses import asdict
import json
import os
from pathlib import Path
import stat
import sys
import tempfile

from test341_lab import (LabCase, ORIGINAL, WRITER, Snapshot, PINS, inputs, m, populate,
                         qualify, refs, verify)

CASE = LabCase(
    m.Identity("42002ad5b2779d4d4b58e612a2033bd4336141d8",
               "f607854efd37748f09f7d8ff4c3150ae08d6342b",
               "320215580a64b9d91b768331a9243ee83b2e7785c9bbcce5b403e8c36f2867a2",
               11575068, 343, "GIS-LAST-GPS-A"),
    "refs/heads/candidate/gis-last-gps-343",
    "a9e0319e664c1283b2a6cf94ef46d75d070f19ce",
    WRITER.identity.git_blob_oid, WRITER.identity.sha256)


def main():
    m.require(os.geteuid() > 0 and not sys.argv[1:], "ordinary local lab only")
    head, runtime, assets = inputs(CASE)
    with tempfile.TemporaryDirectory(prefix="gis-gps343-") as tmp:
        root = Path(tmp)
        m.require(stat.S_IMODE(root.stat().st_mode) == 0o700, "private directory")
        public = root / "fixture"
        populate(public, runtime, assets)
        verify(public, runtime, assets)
        for previous in (ORIGINAL.identity, WRITER.identity):
            try:
                Snapshot(public, os.geteuid(), runtime_sha=previous.sha256, runtime_size=previous.size_bytes)
            except m.Stop as exc:
                m.require(str(exc) == "snapshot digest", "unrelated reader error")
            else:
                raise m.Stop("historical reader accepted 343")
        qualify(public, CASE)
        m.require(refs(CASE) == head, "ref changed")
    m.require(not root.exists(), "fixture still present")
    print(json.dumps(dict(scope="LOOPBACK_TLS_OFFLINE_ONLY", release_authorized=False,
                          install_authorized=False, input_main=head, branch=CASE.branch,
                          identity=asdict(CASE.identity), assets=dict(PINS), fixture_removed=True,
                          https_get=6, https_head=6, credential_refusals=6, private_routes_denied=5,
                          wrong_host_rejected=True, post_rejected=True, untrusted_tls_rejected=True,
                          production_preparer_rejected=True, rejected_readers=[340, 341, 342]),
                     indent=2, sort_keys=True))


if __name__ == "__main__":
    main()
