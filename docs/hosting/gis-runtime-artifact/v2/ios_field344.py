"""Disposable simulator-only QA for exact 344 / 345 sources. No access to paired devices.

Run via python3 -E -s -S -B ios_field344.py phone (or tablet) on an ordinary
Mac with the selected iOS runtime already installed. Only the newly created
simulator may be booted, switched, terminated, or removed by this driver.
"""
import json
import os
from pathlib import Path
import platform
import plistlib
import re
import secrets
import shutil
import subprocess
import sys
import tempfile
import time

from test_gps_start344 import CASE
from test_recovery345 import CASE as RECOVERY
from test341_lab import TestOnlyServer, running
from origin import PINS, model as m, static
from prepare_v2_local import REPO
import prepare_artifact as prep

HERE = Path(__file__).resolve().parent
BID = "invalid.tmar.gis.simulator.field344"
RUNTIME = "com.apple.CoreSimulator.SimRuntime.iOS-27-2"
DEVICES = {"phone": "iPhone-16", "tablet": "iPad-Air-11-inch-M4"}


def run(*args, timeout=45):
    return subprocess.check_output(args, stdin=subprocess.DEVNULL, timeout=timeout, text=True).strip()


def sim(*args, timeout=45):
    return run("xcrun", "simctl", *args, timeout=timeout)


def devices():
    return {d["udid"]: (rid, d["name"], d["state"])
            for rid, group in json.loads(sim("list", "devices", "-j"))["devices"].items() for d in group}


class Memory:
    def __init__(self, case):
        i = case.identity
        def load(name):
            return prep.git(REPO, "--no-lazy-fetch", "show", i.source_commit + ":" + name)
        html = load(m.RUNTIME)
        m.Snapshot(i, html).validate()
        actual = prep.line(REPO, "rev-parse", "HEAD:" + m.RUNTIME)
        if case is RECOVERY and actual == case.base_blob:
            m.require(prep.line(REPO, "rev-parse", "HEAD") == case.base and
                      prep.line(REPO, "rev-parse", "origin/" + case.branch.removeprefix("refs/heads/")) == i.source_commit
                      and prep.line(REPO, "rev-parse", i.source_commit + "^") == case.base,
                      "candidate ancestry drift")
        else:
            m.require(actual == i.git_blob_oid, "field source drift")
        m.require(prep.line(REPO, "rev-parse", i.source_commit + ":" + m.RUNTIME) == i.git_blob_oid, "blob drift")
        self.routes = {static.RUNTIME_PATH: (html, "text/html; charset=utf-8")}
        for route, digest in PINS.items():
            data = load(route[1:])
            m.require(m.sha(data) == digest, "asset digest")
            self.routes[route] = (data, static.ASSETS[route][1])
        self.documents = 0

    def read(self, route):
        if route not in self.routes:
            raise FileNotFoundError("outside field trial")
        if route == static.RUNTIME_PATH:
            self.documents += 1
        return (*self.routes[route], "Thu, 01 Jan 1970 00:00:00 GMT")


def make_app(root, authority, mode, device):
    app = root / "Field.app"
    app.mkdir()
    sdk = run("xcrun", "--sdk", "iphonesimulator", "--show-sdk-path")
    run("xcrun", "--sdk", "iphonesimulator", "swiftc", "-swift-version", "5", "-parse-as-library",
        "-sdk", sdk, "-target", "arm64-apple-ios18.0-simulator", "-module-cache-path", str(root / "cache"),
        str(HERE / "ios_field344.swift"), "-o", str(app / "Field"), timeout=150)
    spec = dict(CFBundlePackageType="APPL", CFBundleExecutable="Field", CFBundleName="GIS Field QA",
                CFBundleIdentifier=BID, CFBundleVersion="1", CFBundleShortVersionString="1.0",
                CFBundleSupportedPlatforms=["iPhoneSimulator"], UIDeviceFamily=[1, 2],
                MinimumOSVersion="18.0", LSRequiresIPhoneOS=True, UILaunchScreen={},
                UIApplicationSceneManifest={"UIApplicationSupportsMultipleScenes": False},
                GISLoopback="http://" + authority + "/gis")
    (app / "Info.plist").write_bytes(plistlib.dumps(spec))
    if mode in ("field-345", "recovery-345"):
        js = run("node", str(HERE / "ios_recovery345.cjs"), "field" if mode == "field-345" else device)
        m.require("345,'GIS-GPS-RECOVERY-A'" in js and "MutationObserver" not in js, "345 test scope")
    else:
        driver = {"field": "ios_field344.cjs", "interrupted-pause": "ios_pause344.cjs",
                  "lab-hud": "ios_hud_lab344.cjs"}[mode]
        js = run("node", str(HERE / driver))
    m.require("window.iosFieldCheck" in js, "missing test instrumentation")
    (app / "checks.js").write_text(js, encoding="utf8")
    return app


def exercise(uid, app, receipt):
    def stage(value):
        receipt["stage"] = value
        print("STAGE", receipt["device"], value, flush=True)

    stage("boot")
    sim("bootstatus", uid, "-b", timeout=160)
    stage("install-local-fixture")
    sim("install", uid, str(app), timeout=70)
    folder = Path(sim("get_app_container", uid, BID, "data")).resolve(strict=True)
    m.require(uid in folder.parts and folder.name and "Application" in folder.parts, "simulator container")
    directory = folder / "Documents"
    def read(key):
        file = directory / ("gis-check-" + key + ".json")
        cutoff = time.monotonic() + 55
        while not file.exists() and time.monotonic() < cutoff:
            time.sleep(0.3)
        m.require(file.is_file() and not file.is_symlink() and file.stat().st_size < 32768,
                  "result missing at " + key)
        row = json.loads(file.read_bytes())
        if row.get("ok") is not True:
            receipt["failure"] = row
            raise ValueError("failed assertion at " + key)
        if key != "away":
            fields = ("completed", "info", "surface", "hidden", "cleared", "states", "controls",
                      "interruption", "access", "confirmation", "retryCheck")
            receipt["observations"][key] = {k: row[k] for k in fields
                                            if k in row}
            receipt["observations"][key]["tiles"] = row["map"]["present"]
            receipt["observations"][key]["samples"] = len(row["rec"]["points"])
            receipt["observations"][key]["recorder"] = row["rec"]["status"]
        return row

    def launch(key):
        stage(key)
        line = sim("launch", uid, BID, key)
        m.require(re.fullmatch(re.escape(BID) + r": [1-9][0-9]*", line), "simulator process")
        return int(line.split()[-1])

    first = launch("start")
    initial = read("start")
    stage("switch-app")
    sim("launch", uid, "com.apple.Preferences")
    m.require(read("away")["state"] == "enteredBackground", "application did not enter background")
    time.sleep(2)
    m.require(launch("return") == first, "unexpected relaunch during app switch")
    back = read("return")
    m.require(back["hidden"] > 0 and back["cleared"] == 1 and back["map"] == initial["map"],
              "hidden or interrupted state")
    processes = {first}
    for phase in ("partial", "complete"):
        time.sleep(1)
        sim("terminate", uid, BID)
        pid = launch(phase)
        m.require(pid not in processes, "cold relaunch missing")
        processes.add(pid)
        current = read(phase)
        m.require(current["rec"]["id"] == back["rec"]["id"] and current["info"]["locks"], "journal or Web Locks")
    obs = receipt["observations"]
    phases = ("return", "partial", "complete")
    if receipt.get("scenario") in ("interrupted-pause", "lab-hud", "recovery-345"):
        # First return is intentionally uncommitted. Only accept a real, observed abort.
        m.require(obs["return"]["interruption"]["aborted"] == 1 and obs["return"]["recorder"] == "recording",
                  "missing interrupted write")
        for key, command in (("return", "gpsRetry"), ("partial", "gpsRecover")):
            m.require(obs[key]["access"]["command"] == command, "missing control measurement")
        receipt["unreachable"] = [obs[k]["access"]["command"] for k in ("return", "partial")
                                  if not obs[k]["access"]["reachable"]]
        if receipt["scenario"] == "lab-hud" or (receipt["scenario"] == "recovery-345"
                                                  and receipt["device"] == DEVICES["phone"]):
            m.require(obs["complete"].get("retryCheck") == {"aborted": 1, "retried": True, "stopped": True}
                      and obs["partial"].get("confirmation") == {"cancelKeptDraft": True,
                           "approvedPaused": True, "prompts": 2}, "missing retry or confirmation")
        phases = ("partial", "complete")
    mismatch = [k for k in phases if obs[k]["recorder"] != "paused"]
    receipt.update(background="watch stopped", journalPauseMismatch=mismatch, launches=len(processes),
                   network="offline CSP, server on loopback", location="synthetic only")


def main(key, mode="field"):
    m.require(sys.platform == "darwin" and platform.machine() == "arm64" and os.geteuid() > 0, "ordinary Mac")
    m.require(key in DEVICES and shutil.disk_usage(tempfile.gettempdir()).free > 10 * 1024**3, "space or device")
    runtime = next(r for r in json.loads(sim("list", "runtimes", "-j"))["runtimes"]
                   if r["identifier"] == RUNTIME and r["isAvailable"])
    device = "com.apple.CoreSimulator.SimDeviceType." + DEVICES[key]
    m.require(device in [d["identifier"] for d in runtime["supportedDeviceTypes"]], "unsupported type")
    case = RECOVERY if mode in ("field-345", "recovery-345") else CASE
    receipt = dict(scope="iOS Simulator, temporary WKWebView, no physical phone or tablet",
                   platform=runtime["version"], osBuild=runtime["buildversion"], device=DEVICES[key],
                   inputMain=prep.line(REPO, "rev-parse", "HEAD"), source=case.identity.source_commit,
                   sha256=case.identity.sha256, build=case.identity.build, installAuthorized=False, releaseAuthorized=False,
                   physicalDevice=False, status="INCOMPLETE", observations={}, stage="prepare")
    memory = Memory(case)
    name = f"GIS-{case.identity.build}-temporary-" + secrets.token_hex(9)
    with tempfile.TemporaryDirectory(prefix="field344-") as temp, running(TestOnlyServer(memory, None)) as server:
        if mode != "field":
            receipt["scenario"] = mode
        if mode == "lab-hud":
            receipt["scope"] = "LAB only, temporary DOM change on the simulator, not a 344 result"
            receipt["labOnly"] = True
        app = make_app(Path(temp), server.authority, mode, key)
        before = devices()
        uid = sim("create", name, device, RUNTIME, timeout=80)
        m.require(re.fullmatch("[0-9A-Fa-f-]{36}", uid) and uid not in before, "new simulator required")
        def ours():
            return devices().get(uid, (None, None))[:2] == (RUNTIME, name)
        try:
            m.require(ours(), "simulator name and runtime")
            exercise(uid, app, receipt)
            m.require(memory.documents == 3, "expected three HTML responses")
            finding = receipt["journalPauseMismatch"] or receipt.get("unreachable")
            receipt.update(status="FINDING" if finding else "PASS_SCOPED", stage="finished")
        except Exception as exc:
            receipt["reason"] = str(exc)[:130] if isinstance(exc, (m.Stop, ValueError)) else type(exc).__name__
        finally:
            m.require(ours(), "refuse cleanup outside this isolated simulator")
            if devices()[uid][2] != "Shutdown":
                sim("shutdown", uid, timeout=90)
            m.require(ours() and devices()[uid][2] == "Shutdown", "cleanup target")
            sim("delete", uid, timeout=90)
            after = devices()
            m.require(uid not in after, "cleanup incomplete")
            receipt.update(disposableSimulatorRemoved=True, documents=memory.documents)
    receipt.update(tempRemoved=not Path(temp).exists())
    print("RECEIPT", json.dumps(receipt, sort_keys=True), flush=True)
    return {"PASS_SCOPED": 0, "FINDING": 2, "INCOMPLETE": 1}[receipt["status"]]


if __name__ == "__main__":
    modes = {"--interrupt-pause": "interrupted-pause", "--lab-hud": "lab-hud",
             "--field-345": "field-345", "--recovery-345": "recovery-345"}
    m.require(len(sys.argv) == 2 or (len(sys.argv) == 3 and sys.argv[2] in modes),
              "phone or tablet with a supported scenario required")
    mode = modes[sys.argv[2]] if len(sys.argv) == 3 else "field"
    m.require(mode != "lab-hud" or sys.argv[1] == "phone", "phone-only layout experiment")
    sys.exit(main(sys.argv[1], mode))
