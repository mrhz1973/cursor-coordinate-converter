"""Two transient local origins. The test controller can select only 337 or 339.

No remote API or disk switch. This adapter exercises browser state, not
the publisher. The actual backup transaction is tested separately.
"""
import json
import os
from pathlib import Path
import sys

from origin import LabServer, Snapshot, test_snapshot
from test_origin import running


class Reference:
    def __init__(self, root):
        self.sites = {}
        for name, build, sha, length in (
            ("reference-337", 337, "40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960", 11557899),
            ("candidate-339", 339, "305d1e9939aec320413a36f03baefdacff308d0793db15f89adf20a426ba0608", 11562742),
        ):
            self.sites[build] = Snapshot(root / name, os.geteuid(), runtime_sha=sha,
                                         runtime_size=length)
        self.current = self.sites[337]

    def read(self, route):
        return self.current.read(route)


def main():
    root = Path(os.environ["GIS_V2_LOCAL_PACK"])
    ref = Reference(root)
    test = test_snapshot(root / "test-340", os.geteuid())
    with running(LabServer(ref)) as live, running(LabServer(test)) as trial:
        print(json.dumps({"ref": live.authority, "test": trial.authority}), flush=True)
        for line in sys.stdin:
            if line.strip() == "close":
                return
            build = int(line.strip())
            ref.current = ref.sites[build]
            print(json.dumps({"selected": build}), flush=True)


if __name__ == "__main__":
    main()
