"""Check profile ownership in two nonpersistent macOS WKWebViews.

No user data, service installation or external requests. --gps-rollback-343
patches a temporary copy only, reverses it, and retains the preview in memory.
Default is the 341 experiment. Use --profile-342 or --visible-342 to test the writer.
The --gps-start-343 case reloads a single WebKit view with a synthetic location.
"""
from pathlib import Path
import json
import os
import subprocess
import tempfile
import sys

from test341_lab import CANDIDATE, TestOnlyServer, running
from origin import PINS, model as m, static
from prepare_v2_local import REPO
import prepare_artifact as prep

HERE = Path(__file__).resolve().parent
EXPERIMENT = "94050fbd61280041ffddb2124be4713960e15989302a04cac41c1b20aaf9a313"


WRITER = "fdf93c76bbeaf5985129b2d7b700e3cc34a910e4"
PIN = "1b32bba39dad5ab5a1b25bda4076c0a14c845d417edaca6dbc71128f065f2be9"


def trial(writer, gps_start=False, rollback=False, exact=False, lab=False, compact=False, emergency=False):
    sequence = []
    if rollback:
        m.require(writer and gps_start, "preview requires 343")
        baseline = prep.git(REPO, "--no-lazy-fetch", "show",
                            "02b5a7b80305057300b66047eaa940a59127281e:" + m.RUNTIME)
        m.require(m.sha(baseline) == "40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960",
                  "337 drift")

    if lab:
        m.require(exact and rollback, "recovery LAB requires 344")
        code = """const fs=require('node:fs'),cp=require('node:child_process');
        const git=(...a)=>cp.execFileSync('git',['--no-lazy-fetch',...a],{maxBuffer:20*1024*1024});
        process.stdout.write(require(process.argv[1]).preview(git,fs.readFileSync(0)));"""
        recovery = subprocess.run(["node", "-e", code, str(HERE / "recovery_consent_lab.cjs"),
                                   "--lab-recovery-data"], cwd=REPO, input=baseline,
                                  stdout=subprocess.PIPE, timeout=30, check=True).stdout
        m.require(m.sha(recovery) == "8095d00abb73624610028bf5206b4862b73f17434d3770c5e81582b9dd4407ce",
                  "LAB response drift")
    recovered = "337E" if emergency else ("LAB" if lab else "337")
    current = "345" if compact else "344"

    def cached(ref, filename):
        return prep.git(REPO, "--no-lazy-fetch", "show", ref + ":" + filename)

    if emergency:
        m.require(compact and not lab, "emergency mode")
        emergency_identity = m.Identity("3a2e866072057d498ca21e8138790c40ab681f44", "9ba1ebdebe7acbee0062547c72b2ad00ee711e2b",
                                        "67a7f733c83b4641afba0f6d7b39e321df82b52e4c249ce209474f52d8ae9a6b",
                                        11558891, 337, "GIS-EMERGENCY-337E")
        recovery = cached(emergency_identity.source_commit, m.RUNTIME)
        m.Snapshot(emergency_identity, recovery).validate()
        m.require(prep.line(REPO,"rev-parse",emergency_identity.source_commit + ":" + m.RUNTIME)
                  == emergency_identity.git_blob_oid, "emergency blob")
    if exact:
        if compact:
            from test_recovery345 import CASE
        else:
            from test_gps_start344 import CASE
        m.require(writer and gps_start and rollback, "exact mode")
        source = CASE.identity.source_commit
        html = cached(source, m.RUNTIME)
        m.Snapshot(CASE.identity, html).validate()
    elif gps_start:
        source = "42002ad5b2779d4d4b58e612a2033bd4336141d8"
        html = cached(source, m.RUNTIME)
        m.require(m.sha(html) == "320215580a64b9d91b768331a9243ee83b2e7785c9bbcce5b403e8c36f2867a2"
                  and len(html) == 11575068, "343 bytes drift")
        if rollback:
            original = html
            delta = (HERE / "reopen_after_rollback.patch").read_bytes()
            m.require(m.sha(delta) == "2ad88ee0ec35cc910c602fc1ab66e412b1488b420ca8a3de7449aacbb8f5003d",
                      "patch drift")
            with tempfile.TemporaryDirectory(prefix="gis-reopen-") as temp:
                path = Path(temp) / m.RUNTIME
                path.write_bytes(original)
                apply = ["git", "apply", "--no-index", "--whitespace=error-all"]
                subprocess.run(apply + ["-"], input=delta, cwd=temp, check=True, timeout=10)
                html = path.read_bytes()
                m.require(m.sha(html) == "9587fcfdc6175a51d3e7fb1bfe305fca59a7add7c212ba493830b5d14ddadb48",
                          "preview drift")
                subprocess.run(apply + ["--reverse", "-"], input=delta, cwd=temp, check=True, timeout=10)
                m.require(path.read_bytes() == original, "reverse drift")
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
            if rollback and route == static.RUNTIME_PATH:
                sequence.append(recovered if len(sequence) == 2 else (current if exact else "preview"))
                if sequence[-1] == recovered:
                    return (recovery if lab or emergency else baseline), "text/html; charset=utf-8", "Thu, 01 Jan 1970 00:00:00 GMT"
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
    if exact:
        receipt.update(experimental=lab, physicalDevice=False, sha256=m.sha(html),
                       sequence=sequence, baselineSha256=m.sha(baseline))
        if lab:
            receipt.update(labResponse=m.sha(recovery), recoveryAuthorized=False)
        if emergency:
            receipt.update(emergencySha256=m.sha(recovery), emergencySource=emergency_identity.source_commit,
                           recoveryAuthorized=False)
        if result.returncode == 0:
            m.require(sequence == [current, current, recovered, current, current], "wrong order")
    elif rollback:
        receipt.update(experimental=True, physicalDevice=False, inputSha256=m.sha(original),
                       patchSha256=m.sha(delta), previewSha256=m.sha(html),
                       reverseExact=True, sequence=sequence, removed=not path.exists())
        if result.returncode == 0:
            m.require(sequence == ["preview", "preview", "337", "preview", "preview"], "wrong order")
    else:
        receipt["sha256" if writer else "experimentSha256"] = m.sha(html)
    print(json.dumps(receipt, indent=2))
    return result.returncode


if __name__ == "__main__":
    m.require(sys.platform == "darwin" and os.geteuid() != 0, "ordinary Mac account")
    mode = sys.argv[1:]
    lab = mode == ["--lab-recovery-data"]
    emergency = mode == ["--emergency-345"]
    compact = emergency or mode == ["--restore-345"]
    exact = compact or lab or mode == ["--restore-344"]
    rollback = exact or mode == ["--gps-rollback-343"]
    m.require(rollback or mode in ([], ["--profile-342"], ["--visible-342"], ["--gps-start-343"]), "unknown mode")
    sys.exit(trial(bool(mode), rollback or mode == ["--gps-start-343"], rollback, exact, lab, compact, emergency))
