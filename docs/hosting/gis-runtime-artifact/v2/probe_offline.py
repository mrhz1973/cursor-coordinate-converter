"""Unreleased policy experiment; memory only, never part of a candidate packet.

The input snapshots are validated before this experiment. The HTML served by
this probe has a different SHA and marker. It cannot be a release receipt.
"""
import json
import os
from pathlib import Path

from browser_lab import Reference
from origin import LabServer, test_snapshot, static, model
from test_origin import running


class Probe:
    def __init__(self, snapshot):
        self.original = snapshot
        data, mime, date = snapshot.read(static.RUNTIME_PATH)
        self.before = model.sha(data)
        changes = (
            (b"@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');",
             b"/* use local font fallback */"),
            (b"  forceOffline: false,", b"  forceOffline: true,"),
            (b'<html lang="it"', b'<html data-gis-probe="lab-only" lang="it"'),
            (b"<title>TMAR GIS Tool", b'<link rel="icon" href="data:,"><title>TMAR GIS Tool'),
        )
        for old, new in changes:
            model.require(data.count(old) == 1 and new not in data, "probe drift")
            data = data.replace(old, new, 1)
        self.html = (data, mime, date)
        self.after = model.sha(data)
        for old, new in reversed(changes):
            data = data.replace(new, old, 1)
        model.require(self.before != self.after and model.sha(data) == self.before,
                      "probe not reversible")

    def read(self, path):
        return self.html if path == static.RUNTIME_PATH else self.original.read(path)


def main():
    root = Path(os.environ["GIS_V2_LOCAL_PACK"])
    ref = Probe(Reference(root).sites[339])
    test = Probe(test_snapshot(root / "test-340", os.geteuid()))
    with running(LabServer(ref)) as live, running(LabServer(test)) as trial:
        print(json.dumps({"ref": live.authority, "test": trial.authority,
                          "derived": [{"base": p.before, "lab": p.after} for p in (ref, test)]}),
              flush=True)
        if input() != "close":
            raise ValueError("unexpected input")


if __name__ == "__main__":
    main()
