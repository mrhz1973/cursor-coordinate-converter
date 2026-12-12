"""Run the opt-in writer experiment in two nonpersistent macOS WKWebViews.

No modified HTML file, user data, service installation or external requests.
Run from a synchronized checkout with the exact 341 and its assets cached.
"""
from pathlib import Path
import json
import os
import subprocess
import sys

from test341_lab import CANDIDATE, TestOnlyServer, running
from origin import PINS, model as m, static
from prepare_v2_local import REPO
import prepare_artifact as prep

HERE = Path(__file__).resolve().parent
EXPERIMENT = "94050fbd61280041ffddb2124be4713960e15989302a04cac41c1b20aaf9a313"


def trial():
    def cached(ref, filename):
        return prep.git(REPO, "--no-lazy-fetch", "show", ref + ":" + filename)

    data = cached(CANDIDATE.source_commit, m.RUNTIME)
    m.Snapshot(CANDIDATE, data).validate()
    m.require(cached("HEAD", m.RUNTIME) == data, "341 required on main")
    code = """const t=require('./writers341.cjs'),fs=require('node:fs');
    process.stdout.write(t.patch(fs.readFileSync(0),{experimental:true}));"""
    html = subprocess.run(["node", "-e", code], cwd=HERE, input=data,
                          stdout=subprocess.PIPE, check=True, timeout=25).stdout
    m.require(m.sha(html) == EXPERIMENT, "experimental bytes drift")
    routes = {static.RUNTIME_PATH: (html, "text/html; charset=utf-8")}
    for route, digest in PINS.items():
        data = cached(CANDIDATE.source_commit, route[1:])
        m.require(m.sha(data) == digest, "asset digest")
        routes[route] = (data, static.ASSETS[route][1])

    class Memory:
        def read(self, route):
            if route not in routes:
                raise FileNotFoundError("outside trial")
            return (*routes[route], "Thu, 01 Jan 1970 00:00:00 GMT")

    with running(TestOnlyServer(Memory(), None)) as srv:
        url = "http://" + srv.authority + "/gis"
        result = subprocess.run(["swift", str(HERE / "webkit_writers341.swift"), url],
                                stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, timeout=100)
    m.require(result.returncode in (0, 2) and result.stdout.strip(), "WebKit trial missing")
    receipt = json.loads(result.stdout)
    receipt.update(experimental=True, source=CANDIDATE.source_commit,
                   experimentSha256=EXPERIMENT, releaseAuthorized=False,
                   inputMain=prep.line(REPO, "rev-parse", "HEAD"))
    print(json.dumps(receipt, indent=2))
    return result.returncode


if __name__ == "__main__":
    m.require(sys.platform == "darwin" and os.geteuid() != 0, "ordinary Mac account")
    sys.exit(trial())
