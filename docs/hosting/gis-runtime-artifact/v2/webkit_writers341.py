"""Check profile ownership in two nonpersistent macOS WKWebViews.

No modified HTML file, user data, service installation or external requests.
Default is the 341 experiment. Use --profile-342 or --visible-342 to test the writer.
The --gps-start-343 case reloads a single WebKit view with a synthetic location.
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


WRITER = "fdf93c76bbeaf5985129b2d7b700e3cc34a910e4"
PIN = "1b32bba39dad5ab5a1b25bda4076c0a14c845d417edaca6dbc71128f065f2be9"


def trial(writer, gps_start=False):
    def cached(ref, filename):
        return prep.git(REPO, "--no-lazy-fetch", "show", ref + ":" + filename)

    if gps_start:
        source = "42002ad5b2779d4d4b58e612a2033bd4336141d8"
        html = cached(source, m.RUNTIME)
        m.require(m.sha(html) == "320215580a64b9d91b768331a9243ee83b2e7785c9bbcce5b403e8c36f2867a2"
                  and len(html) == 11575068, "343 bytes drift")
    elif writer:
        source = WRITER
        html = cached(source, m.RUNTIME)
        m.require(m.sha(html) == PIN and len(html) == 11570852, "342 bytes drift")
    else:
        source = CANDIDATE.source_commit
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
        data = cached(source, route[1:])
        m.require(m.sha(data) == digest, "asset digest")
        routes[route] = (data, static.ASSETS[route][1])

    class Memory:
        def read(self, route):
            if route not in routes:
                raise FileNotFoundError("outside trial")
            return (*routes[route], "Thu, 01 Jan 1970 00:00:00 GMT")

    with running(TestOnlyServer(Memory(), None)) as srv:
        url = "http://" + srv.authority + "/gis"
        args = ["swift", str(HERE / "webkit_writers341.swift"), url]
        if writer:
            args.append(sys.argv[1])
        result = subprocess.run(args, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, timeout=100)
    m.require(result.returncode in (0, 2) and result.stdout.strip(), "WebKit trial missing")
    receipt = json.loads(result.stdout)
    receipt.update(experimental=not writer, source=source, releaseAuthorized=False,
                   inputMain=prep.line(REPO, "rev-parse", "HEAD"))
    receipt["sha256" if writer else "experimentSha256"] = m.sha(html)
    print(json.dumps(receipt, indent=2))
    return result.returncode


if __name__ == "__main__":
    m.require(sys.platform == "darwin" and os.geteuid() != 0, "ordinary Mac account")
    m.require(sys.argv[1:] in ([], ["--profile-342"], ["--visible-342"], ["--gps-start-343"]), "unknown mode")
    sys.exit(trial(bool(sys.argv[1:]), sys.argv[1:] == ["--gps-start-343"]))
