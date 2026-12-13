"""Isolated 344 only. Exercise the existing local transport and dispose of the fixture."""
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

CASE = LabCase(
    m.Identity("ba8d6ae2d8647e31d8f8a391e054ba630921cce1",
               "a61e0d019d15b1db91a0f50e4e5981937e691a8d",
               "83322445e21d1862f2363458da85683c080705cc7bd5890d8026fa1b8144ab5a",
               11576573, 344, "GIS-GPS-ROLLBACK-A"),
    "refs/heads/candidate/gis-gps-rollback-344",
    "c3c2ccda268862946906acfcd1b89170cb644a76",
    LAST_GPS.identity.git_blob_oid, LAST_GPS.identity.sha256)


def main():
    m.require(os.geteuid() > 0 and not sys.argv[1:], "ordinary local lab only")
    head, runtime, assets = inputs(CASE)
    with tempfile.TemporaryDirectory(prefix="gis-gps344-") as tmp:
        root = Path(tmp)
        m.require(stat.S_IMODE(root.stat().st_mode) == 0o700, "private directory")
        public = root / "fixture"
        populate(public, runtime, assets)
        verify(public, runtime, assets)
        for previous in (ORIGINAL.identity, WRITER.identity, LAST_GPS.identity):
            try:
                Snapshot(public, os.geteuid(), runtime_sha=previous.sha256, runtime_size=previous.size_bytes)
            except m.Stop as exc:
                m.require(str(exc) == "snapshot digest", "unrelated reader error")
            else:
                raise m.Stop("historical reader accepted 344")
        qualify(public, CASE)
        m.require(refs(CASE) == head, "ref changed")
    m.require(not root.exists(), "fixture still present")
    print(json.dumps(dict(scope="LOOPBACK_TLS_OFFLINE_ONLY", release_authorized=False,
                          install_authorized=False, input_main=head, branch=CASE.branch,
                          identity=asdict(CASE.identity), assets=dict(PINS), fixture_removed=True,
                          https_get=6, https_head=6, credential_refusals=6, private_routes_denied=5,
                          wrong_host_rejected=True, post_rejected=True, untrusted_tls_rejected=True,
                          production_preparer_rejected=True, rejected_readers=[340, 341, 342, 343]),
                     indent=2, sort_keys=True))


if __name__ == "__main__":
    main()
