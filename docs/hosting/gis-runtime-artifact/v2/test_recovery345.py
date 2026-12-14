"""Isolated 345 only. Exercise the existing local transport and dispose of the fixture."""
from dataclasses import asdict
import json
import os
from pathlib import Path
import stat
import sys
import tempfile

from test341_lab import (LabCase, ORIGINAL, WRITER, Snapshot, PINS, inputs, m, populate,
                         qualify, refs, verify)

from test_gps_start343 import CASE as LAST_GPS
from test_gps_start344 import CASE as REOPEN

CASE = LabCase(
    m.Identity("1ed89672d82b1e6c1fa552da537775c89cc4349f",
               "e46960b9cbf67061494da8f61af2447f26ad560d",
               "96170c2bb917d9d2eec1028618760a971fe2fcbeb6a6193c3c5272b71783d6ee",
               11576980, 345, "GIS-GPS-RECOVERY-A"),
    "refs/heads/candidate/gis-compact-recovery-345",
    "eb6fc36a006e45c64e35339ae5fb5fdb046f4534",
    REOPEN.identity.git_blob_oid, REOPEN.identity.sha256)


def main():
    m.require(os.geteuid() > 0 and not sys.argv[1:], "ordinary local lab only")
    head, runtime, assets = inputs(CASE)
    with tempfile.TemporaryDirectory(prefix="gis-gps345-") as tmp:
        root = Path(tmp)
        m.require(stat.S_IMODE(root.stat().st_mode) == 0o700, "private directory")
        public = root / "fixture"
        populate(public, runtime, assets)
        verify(public, runtime, assets)
        for previous in (ORIGINAL.identity, WRITER.identity, LAST_GPS.identity, REOPEN.identity):
            try:
                Snapshot(public, os.geteuid(), runtime_sha=previous.sha256, runtime_size=previous.size_bytes)
            except m.Stop as exc:
                m.require(str(exc) == "snapshot digest", "unrelated reader error")
            else:
                raise m.Stop("historical reader accepted 345")
        qualify(public, CASE)
        m.require(refs(CASE) == head, "ref changed")
    m.require(not root.exists(), "fixture still present")
    print(json.dumps(dict(scope="LOOPBACK_TLS_OFFLINE_ONLY", release_authorized=False,
                          install_authorized=False, input_main=head, branch=CASE.branch,
                          identity=asdict(CASE.identity), assets=dict(PINS), fixture_removed=True,
                          https_get=6, https_head=6, credential_refusals=6, private_routes_denied=5,
                          wrong_host_rejected=True, post_rejected=True, untrusted_tls_rejected=True,
                          production_preparer_rejected=True, rejected_readers=[340, 341, 342, 343, 344]),
                     indent=2, sort_keys=True))


if __name__ == "__main__":
    main()
