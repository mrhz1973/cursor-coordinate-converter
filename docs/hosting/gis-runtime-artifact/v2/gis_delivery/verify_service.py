"""Local filesystem and rollback checks. All service operations are simulated."""
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch
import json
import os
import subprocess

import prepare
import service_delivery as live


def simulate(case, old, new):
    with TemporaryDirectory(prefix="gis-delivery-test-") as td:
        target = Path(td) / live.TARGET.name
        backup = Path(td) / "recovery"
        live.create(target, old, 0o644)
        live.create(backup, old, 0o600)
        observed = []
        real_read = live.read_file

        def owned(path, expected, mode=0o644, uid=None):
            return real_read(path, expected, mode, os.geteuid())

        def restart():
            outcome = live.digest(target.read_bytes())
            observed.append(outcome)
            if len(observed) == 1 and case == "restart":
                raise subprocess.CalledProcessError(1, "simulated")
            if len(observed) == 2 and case == "recovery_failure":
                raise RuntimeError("simulated")
            return (2, 0)

        def slow():
            if case == "backup_corruption":
                backup.write_bytes(b"changed")
            if case == "drift":
                target.write_bytes(b"changed")
            if case in ("interrupted", "backup_corruption", "drift", "recovery_failure"):
                raise TimeoutError
            return 11

        def smoke():
            if len(observed) == 1 and case == "https":
                raise RuntimeError("bad response")

        with patch.multiple(live, TARGET=target, read_file=owned, restart=restart,
                            proof_slow=slow, smoke=smoke, stable=lambda _: None,
                            state=lambda _: (2, 0)):
            result = live.change(new, old, (1, 0), [], backup)
        status = result["status"]
        if case == "success":
            assert status == "APPLIED" and observed == [live.NEW]
            assert target.read_bytes() == new and backup.read_bytes() == old
        elif case in ("drift", "backup_corruption"):
            assert status == "CHECK_REQUIRED" and observed == [live.NEW]
            assert target.read_bytes() == (b"changed" if case == "drift" else new)
        else:
            assert status == ("CHECK_REQUIRED" if case == "recovery_failure" else "ROLLED_BACK")
            assert observed == [live.NEW, live.OLD] and target.read_bytes() == old
        assert target.stat().st_mode & 0o777 == 0o644
        assert {f.name for f in Path(td).iterdir()} == {target.name, backup.name}
        return status


if __name__ == "__main__":
    if not __debug__ or os.geteuid() == 0:
        raise SystemExit("ordinary QA user with assertions required")
    before, after, _ = prepare.materials()
    cases = ["success", "restart", "https", "interrupted", "drift", "backup_corruption",
             "recovery_failure"]
    print(json.dumps({"tests": {case: simulate(case, before, after) for case in cases},
                      "script_sha256": live.digest(Path(live.__file__).read_bytes()),
                      "status": "PASS_LOCAL_ONLY"}))
