"""Exercise a self-contained 345 web view without a web server, certificate or device.

Run on a clean Mac checkout with the existing simulator, using one argument
(field or recovery). No signing tools, paired devices or outside listeners.
"""
import json
import os
from pathlib import Path
import platform
import plistlib
import re
import secrets
import shutil
import sys
import tempfile
import time

import ios_field344 as field
from ios_field344 import RECOVERY, REPO, RUNTIME, devices, m, prep, run, sim

HERE = Path(__file__).resolve().parent
BID = "invalid.tmar.gis.qa.offline345"


def compiler(root, simulator):
    sdk = "iphonesimulator" if simulator else "iphoneos"
    target = "arm64-apple-ios18.0" + ("-simulator" if simulator else "")
    return ("xcrun", "--sdk", sdk, "swiftc", "-swift-version", "5", "-parse-as-library",
            "-sdk", run("xcrun", "--sdk", sdk, "--show-sdk-path"), "-target", target,
            "-warnings-as-errors", "-module-cache-path", str(root / "cache"), str(HERE / "ios_offline345.swift"))


def prepare(root, mode):
    source = field.Memory(RECOVERY)
    data = source.routes[field.static.RUNTIME_PATH][0]
    i = RECOVERY.identity
    m.require(prep.line(REPO, "rev-parse", "HEAD:" + m.RUNTIME) == i.git_blob_oid and
              data == prep.git(REPO, "--no-lazy-fetch", "show", "HEAD:" + m.RUNTIME), "main bytes required")
    m.require(mode in ("field", "recovery"), "unknown exercise")
    js = run("node", str(field.HERE / "ios_recovery345.cjs"), "phone" if mode == "recovery" else "field")
    m.require("345,'GIS-GPS-RECOVERY-A'" in js and "window.iosFieldCheck" in js and
              "MutationObserver" not in js, "test script")
    # Only syntax and SDK checking for hardware. Build an executable for Simulator alone.
    run(*compiler(root, False), "-typecheck", timeout=150)
    app = root / "Offline345.app"
    app.mkdir()
    run(*compiler(root, True), "-o", str(app / "Offline345"), timeout=150)
    spec = dict(CFBundlePackageType="APPL", CFBundleExecutable="Offline345", CFBundleName="GIS 345 QA",
                CFBundleIdentifier=BID, CFBundleVersion="1", CFBundleShortVersionString="1.0",
                CFBundleSupportedPlatforms=["iPhoneSimulator"], UIDeviceFamily=[1, 2],
                MinimumOSVersion="18.0", LSRequiresIPhoneOS=True, UILaunchScreen={}, GISQA=mode,
                UIApplicationSceneManifest={"UIApplicationSupportsMultipleScenes": False})
    (app / "Info.plist").write_bytes(plistlib.dumps(spec))
    (app / "runtime.html").write_bytes(data)
    (app / "checks.js").write_bytes(js.encode())
    m.require((app / "runtime.html").read_bytes() == data, "bundled HTML drift")
    return app


def receipt(directory, key, timeout=42):
    def read(path):
        m.require(path.is_file() and not path.is_symlink() and path.stat().st_size <= 32768, "receipt bounds")
        return json.loads(path.read_bytes())
    end = time.monotonic() + timeout
    file = directory / ("gis-check-" + key + ".json")
    failed = directory / "gis-check-failure.json"
    while not file.exists() and not failed.exists() and time.monotonic() < end:
        time.sleep(0.2)
    if failed.exists():
        result = read(failed)
        raise m.Stop("stage " + str(result.get("stage")) + " " + str(result.get("reason"))[:140])
    m.require(file.exists(), "missing result for " + key)
    row = read(file)
    m.require(row["ok"] is True, "failed check")
    return row


def trial(uid, app, data, mode):
    sim("bootstatus", uid, "-b", timeout=170)
    sim("install", uid, str(app), timeout=75)
    folder = Path(sim("get_app_container", uid, BID, "data")).resolve(strict=True)
    m.require(uid in folder.parts and "Application" in folder.parts, "non-simulator data")
    directory = folder / "Documents"
    m.require(not list(directory.glob("gis-check-*")), "fresh app required")
    def launch():
        line = sim("launch", uid, BID)
        m.require(re.fullmatch(re.escape(BID) + r": [1-9][0-9]*", line), "process")
        return int(line.split()[-1])

    process = launch()
    processes = {process}
    rows = {}
    for stage in ("start", "return", "partial", "complete"):
        print("STAGE", stage, flush=True)
        if stage == "return":
            sim("launch", uid, "com.apple.Preferences")
            m.require(receipt(directory, "away")["state"] == "enteredBackground", "app switch")
            time.sleep(2)
            m.require(launch() == process, "unexpected cold start")
        elif stage != "start":
            time.sleep(1)
            sim("terminate", uid, BID)
            new = launch()
            m.require(new not in processes, "fresh process required")
            processes.add(new)
        row = receipt(directory, stage)
        rows[stage] = row
        recording = stage == "start" or (mode == "recovery" and stage == "return")
        expected = "recording" if recording else "paused"
        rec = row["rec"]
        m.require(row["info"]["locks"] is True and rec["id"] == rows["start"]["rec"]["id"]
                  and rec["points"] == [1700000000000, 1700000090000] and rec["status"] == expected,
                  "journal, ownership or sample order")
        m.require(row["map"]["present"] == (2 if mode == "field" and stage in ("partial", "complete") else 1),
                  "offline coverage")
        data["stages"][stage] = dict(status=rec["status"], samples=len(rec["points"]),
                                     tiles=row["map"]["present"], checks=row["completed"], info=row["info"])
    back = rows["return"]
    m.require(back["hidden"] > 0 and back["cleared"] == 1 and back["map"] == rows["start"]["map"],
              "sensor or map")
    if mode == "recovery":
        m.require(back["interruption"] == {"targeted": 1, "aborted": 1}
                  and back["access"]["reachable"] and back["access"]["command"] == "gpsRetry"
                  and rows["partial"]["access"]["reachable"] and rows["partial"]["access"]["command"] == "gpsRecover"
                  and rows["partial"]["confirmation"] == {"approvedPaused": True, "cancelKeptDraft": True, "prompts": 2}
                  and rows["complete"]["retryCheck"] == {"aborted": 1, "retried": True, "stopped": True},
                  "incomplete recovery")
        data.update(interruption=back["interruption"], confirmation=rows["partial"]["confirmation"],
                    retry=rows["complete"]["retryCheck"])
    data.update(processes=len(processes), watchStopped=True, localOnly=True)


def main(mode):
    m.require(sys.platform == "darwin" and platform.machine() == "arm64" and os.geteuid() > 0,
              "ordinary Mac account")
    m.require(mode in ("field", "recovery") and shutil.disk_usage(tempfile.gettempdir()).free > 10 * 1024**3,
              "scenario or free space")
    m.require(not prep.line(REPO, "status", "--porcelain"), "dirty checkout")
    head = prep.line(REPO, "rev-parse", "HEAD")
    m.require(prep.line(REPO, "rev-parse", "origin/main") == head, "stale checkout")
    runtime = next(r for r in json.loads(sim("list", "runtimes", "-j"))["runtimes"]
                   if r["identifier"] == RUNTIME and r["isAvailable"])
    device = "com.apple.CoreSimulator.SimDeviceType." + field.DEVICES["phone"]
    m.require(device in [d["identifier"] for d in runtime["supportedDeviceTypes"]], "unsupported device")
    name = "GIS-345-Offline-" + secrets.token_hex(9)
    data = dict(scope="App-local WKWebView simulator, synthetic locations and PNGs",
                mode=mode, platform=runtime["version"], device=field.DEVICES["phone"],
                inputMain=head, source=RECOVERY.identity.source_commit, sha256=RECOVERY.identity.sha256,
                releaseAuthorized=False, physicalDevice=False, status="INCOMPLETE", stages={})
    with tempfile.TemporaryDirectory(prefix="offline345-") as tmp:
        app = prepare(Path(tmp), mode)
        data.update(hardwareSDK="typecheck only", swift=m.sha((HERE / "ios_offline345.swift").read_bytes()),
                    checks=m.sha((app / "checks.js").read_bytes()), driver=m.sha(Path(__file__).read_bytes()))
        before = devices()
        uid = sim("create", name, device, RUNTIME, timeout=80)
        m.require(re.fullmatch("[0-9A-Fa-f-]{36}", uid) and uid not in before, "new simulator required")
        def ours():
            return devices().get(uid, (None, None))[:2] == (RUNTIME, name)
        try:
            m.require(ours(), "simulator identity")
            trial(uid, app, data, mode)
            data["status"] = "PASS_SCOPED"
        except Exception as error:
            data["reason"] = str(error)[:190] if isinstance(error, m.Stop) else type(error).__name__
        finally:
            m.require(ours(), "cleanup restricted to new simulator")
            if devices()[uid][2] != "Shutdown":
                sim("shutdown", uid, timeout=90)
            m.require(ours() and devices()[uid][2] == "Shutdown", "cleanup target")
            sim("delete", uid, timeout=90)
            m.require(uid not in devices(), "simulator cleanup")
            data["simulatorRemoved"] = True
    data["tempRemoved"] = not Path(tmp).exists()
    m.require(prep.line(REPO, "rev-parse", "HEAD") == head and not prep.line(REPO, "status", "--porcelain"),
              "checkout changed")
    print("RESULT_" + mode, json.dumps(data), flush=True)
    return 0 if data["status"] == "PASS_SCOPED" else 2


if __name__ == "__main__":
    m.require(len(sys.argv) == 2, "field or recovery")
    sys.exit(main(sys.argv[1]))
