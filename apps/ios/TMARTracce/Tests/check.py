"""Run with system Python on a Mac with Xcode. No physical device or Apple account."""
import hashlib
import json
import plistlib
import re
import secrets
import shutil
import sqlite3
import subprocess
import tempfile
import time
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BID = "it.tmar.gis.tracce"
RUNTIME = "com.apple.CoreSimulator.SimRuntime.iOS-27-2"
DEVICE = "com.apple.CoreSimulator.SimDeviceType.iPhone-16"
NAME = "TMAR-GPS-" + secrets.token_hex(10)
SOURCES = sorted((ROOT / "Sources").glob("*.swift"))


def require(value, message):
    if not value:
        raise RuntimeError(message)


def run(*cmd, timeout=90, cwd=ROOT):
    p = subprocess.run(cmd, cwd=cwd, capture_output=True, text=True, timeout=timeout)
    if p.returncode:
        print((p.stderr + p.stdout)[:1300], flush=True)
        raise RuntimeError(str(cmd[0]) + " failed")
    return p.stdout.strip()


def sim(*args, **kw):
    return run("xcrun", "simctl", *args, **kw)


def devices():
    return {v["udid"]: (os, v["name"], v["state"])
            for os, group in json.loads(sim("list", "devices", "-j"))["devices"].items() for v in group}


def wait_for(probe, timeout=18):
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        v = probe()
        if v:
            return v
        time.sleep(0.25)
    raise TimeoutError("condition not reached")


def build(tmp, data):
    project = tmp / "Project"
    project.mkdir()
    for f in [*SOURCES, ROOT / "Info.plist", ROOT / "TMARTracce.xcodeproj/project.pbxproj"]:
        dst = project / f.relative_to(ROOT)
        dst.parent.mkdir(exist_ok=True)
        shutil.copyfile(f, dst)
    for platform, sdk in [("iOS", "iphoneos"), ("iOS Simulator", "iphonesimulator")]:
        out = run("xcodebuild", "-quiet", "-project", "TMARTracce.xcodeproj", "-scheme", "TMARTracce",
                  "-configuration", "Release", "-destination", "generic/platform=" + platform,
                  "-derivedDataPath", tmp / "build", "CODE_SIGNING_ALLOWED=NO", "CODE_SIGNING_REQUIRED=NO",
                  "COMPILER_INDEX_STORE_ENABLE=NO", "build", cwd=project, timeout=300)
        require("warning:" not in out, out[:300])
        app = tmp / "build/Build/Products" / ("Release-" + sdk) / "TMARTracce.app"
        plist = plistlib.loads((app / "Info.plist").read_bytes())
        require(plist["UIBackgroundModes"] == ["location"] and plist["CFBundleIdentifier"] == BID, "plist")
        require("NSLocationWhenInUseUsageDescription" in plist and not any("Always" in k for k in plist), "permission")
        binary = (app / "TMARTracce").read_bytes()
        require(b"TMAR_SIM_QA" not in binary and b"export.gpx" not in binary, "driver in Release")
        data[sdk] = "RELEASE_UNSIGNED_OK"
    qa = tmp / "TMARTracce.app"
    shutil.copytree(app, qa)
    run("xcrun", "--sdk", "iphonesimulator", "swiftc", "-swift-version", "5", "-parse-as-library",
        "-target", "arm64-apple-ios18.0-simulator", "-sdk", run("xcrun", "--sdk", "iphonesimulator", "--show-sdk-path"),
        "-module-cache-path", tmp / "cache", "-warnings-as-errors", "-D", "TMAR_SIM_QA",
        *SOURCES, ROOT / "Tests/Driver.swift", "-o", qa / "TMARTracce", timeout=240)
    return qa


def trial(uid, app, tmp, data):
    sim("bootstatus", uid, "-b", timeout=210)
    sim("install", uid, app)
    sim("privacy", uid, "revoke", "location", BID)

    def launch():
        return sim("launch", uid, BID, "-AppleLanguages", "(it)", "-AppleLocale", "it_IT").split(": ")[-1]

    launch()
    sandbox = Path(sim("get_app_container", uid, BID, "data")).resolve(strict=True)
    require(uid in sandbox.parts and "Application" in sandbox.parts, "container")
    doc = sandbox / "Documents"
    db = sandbox / "Library/Application Support/TMAR/tracce.sqlite"

    def command(value, expected):
        ack = doc / "ack"
        if ack.exists():
            ack.unlink()
        (doc / "next").write_text(value)
        (doc / "next").replace(doc / "step")
        wait_for(ack.is_file, 32)
        require(ack.read_text() == expected, f"{value} {ack.read_text()} expected {expected}")

    def query(sql):
        with sqlite3.connect(db.as_uri() + "?mode=ro", uri=True) as c:
            return c.execute(sql).fetchall()

    def count():
        return query("SELECT count(*) FROM points")[0][0]

    def bg():
        f = doc / "background"
        return int(f.read_text()) if f.exists() else 0

    def progress(stage):
        print("STAGE", stage, json.dumps(data, sort_keys=True), flush=True)

    command("state", "idle")
    command("start", "idle-error")
    require(count() == 0 and not query("SELECT id FROM tracks"), "denied must remain idle")
    data["denied"] = True
    sim("terminate", uid, BID)
    sim("privacy", uid, "grant", "location", BID)
    sim("location", uid, "start", "--speed=4", "--interval=1", "0.001,0.001", "0.001,0.035", "0.015,0.045")
    pid = launch()
    command("state", "idle")
    command("start", "running")
    wait_for(lambda: count() >= 4, 38)
    data["foreground"] = count()
    progress("foreground")
    sim("io", uid, "screenshot", tmp / "recording.png")
    sim("launch", uid, "com.apple.Preferences")
    time.sleep(3)
    a, n = bg(), count()
    time.sleep(22)
    data["switch"] = dict(seconds=22, committed=count() - n, background=bg() - a)
    progress("preferences")
    require(pid == launch(), "process changed")
    command("state", "running")
    try:
        sim("io", uid, "screenConfig", "--display=internal", "power", "off")
    except RuntimeError:
        data["display"] = "UNSUPPORTED"
    else:
        try:
            time.sleep(3)
            a, n = bg(), count()
            time.sleep(22)
            data["display"] = dict(seconds=22, committed=count() - n, background=bg() - a)
        finally:
            progress("display-off")
            sim("io", uid, "screenConfig", "--display=internal", "power", "on")
    progress("virtual-screen")
    require(pid == launch(), "process changed")
    if isinstance(data["display"], dict):
        sim("launch", uid, "com.apple.Preferences")
        time.sleep(5)
        sim("io", uid, "screenConfig", "--display=internal", "power", "off")
        try:
            time.sleep(3)
            a, n = bg(), count()
            time.sleep(90)
            rows = query("SELECT ts,lat,lon FROM points ORDER BY ts LIMIT -1 OFFSET %d" % n)
            gaps = [b[0] - a0[0] for a0, b in zip(rows, rows[1:])]
            data["combined"] = dict(seconds=90, committed=len(rows), background=bg() - a,
                                    distinct=len({(row[1], row[2]) for row in rows}),
                                    maxGapMS=max(gaps, default=0))
            progress("combined")
        finally:
            sim("io", uid, "screenConfig", "--display=internal", "power", "on")
        require(pid == launch(), "process changed")
        command("state", "running")
    command("pause", "paused")
    n = count()
    time.sleep(4)
    require(count() == n, "points during pause")
    data["pause"] = True
    command("start", "running")
    wait_for(lambda: count() >= n + 3)
    sim("terminate", uid, BID)
    n = count()
    launch()
    command("state", "paused")
    time.sleep(3)
    require(count() == n, "automatic restart")
    data["recovered"] = n
    command("start", "running")
    wait_for(lambda: count() >= n + 3)
    command("finish", "idle")
    n = count()
    time.sleep(3)
    require(count() == n and query("SELECT saved,recording,n FROM tracks") == [(1, 0, n)], "saved state")
    command("export", "idle")
    gpx = doc / "export.gpx"
    xml = ET.parse(gpx)
    pts = xml.findall(".//{*}trkpt")
    segments = xml.findall(".//{*}trkseg")
    rows = query("SELECT ts,lat,lon,segment FROM points ORDER BY ts")
    require(len(pts) == n and len(segments) == 3 and len({p[3] for p in rows}) == 3, "segments")
    require(len({(p[1], p[2]) for p in rows}) >= 8, "static simulation")
    require(all(abs(float(p.get("lat")) - row[1]) < 1e-7 and abs(float(p.get("lon")) - row[2]) < 1e-7
                for row, p in zip(rows, pts)), "GPX mismatch")
    data["export"] = dict(points=n, segments=len(segments), distinct=len(set((p[1], p[2]) for p in rows)))
    shutil.copyfile(gpx, tmp / "route.gpx")
    progress("saved")
    require(min(data["switch"]["committed"], data["switch"]["background"]) >= 12, "app switch")
    if isinstance(data["display"], dict):
        require(data["display"]["committed"] >= 12, "display off")
        combo = data["combined"]
        require(min(combo["background"], combo["committed"], combo["distinct"]) >= 75 and
                0 < combo["maxGapMS"] < 5000, "gap while app hidden and display off")


def simulate(app, tmp, data):
    require(shutil.disk_usage(tmp).free > 3 * 1024**3, "disk")
    before = devices()
    uid = sim("create", NAME, DEVICE, RUNTIME)
    require(re.fullmatch("[0-9A-Fa-f-]{36}", uid) and uid not in before, "new simulator")

    def ours():
        return devices().get(uid, ())[:2] == (RUNTIME, NAME)

    try:
        require(ours(), "identity")
        trial(uid, app, tmp, data)
    finally:
        require(ours(), "cleanup restricted to the new simulator")
        if devices()[uid][2] != "Shutdown":
            sim("shutdown", uid)
        require(ours() and devices()[uid][2] == "Shutdown", "shutdown")
        sim("delete", uid)
        require(uid not in devices(), "simulator cleanup")
        data["removed"] = True
        print("STAGE removed", flush=True)


def storage(tmp):
    run("xcrun", "swiftc", "-warnings-as-errors", "-parse-as-library", "-module-cache-path", tmp / "mac-cache",
        ROOT / "Sources/Journal.swift", ROOT / "Tests/JournalTest.swift", "-o", tmp / "unit", timeout=150)
    require(run(tmp / "unit", tmp, timeout=120) == "JOURNAL_PASS", "unit")
    small = ET.parse(tmp / "small.gpx")
    require([len(s.findall("{*}trkpt")) for s in small.findall(".//{*}trkseg")] == [3, 1, 1, 2], "split")
    require(small.find(".//{*}time").text == "2023-11-14T22:13:21.000Z", "UTC")
    require(float(small.find(".//{*}ele").text) == 10.75, "altitude")
    stamps = []
    for i, count in enumerate([50000, 1]):
        tree = ET.parse(tmp / ("large%d.gpx" % i))
        times = [p.text for p in tree.findall(".//{*}time")]
        require(len(times) == count, "part")
        stamps.extend(times)
    require(len(set(stamps)) == 50001 and sorted(stamps) == stamps, "boundary")
    print("STAGE journal passed", flush=True)
    return dict(sortedUnique=True, continuity=True, rejectedInvalid=True, rollback=True, isolatedDelete=True,
                restart=True, timeAndElevation=True, pages=[50000, 1])


def codec(tmp, repo, expected):
    versions = {
        "337": ("02b5a7b80305057300b66047eaa940a59127281e",
                "40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960"),
        "345": ("1ed89672d82b1e6c1fa552da537775c89cc4349f",
                "96170c2bb917d9d2eec1028618760a971fe2fcbeb6a6193c3c5272b71783d6ee"),
    }
    for name, (commit, digest) in versions.items():
        data = subprocess.check_output(["git", "--no-lazy-fetch", "show", commit + ":coordinate_converter Claude.html"],
                                       cwd=repo, timeout=20)
        require(hashlib.sha256(data).hexdigest() == digest, "runtime")
        start = data.index(b"function createSpatialTrackCodec(")
        code = data[start:data.index(b"\n}", start)+2]
        (tmp / (name + ".js")).write_bytes(code)
    run("xcrun", "swiftc", "-warnings-as-errors", "-module-cache-path", tmp / "mac-cache",
        ROOT / "Tests/WebCodec.swift", "-o", tmp / "codec", timeout=180)
    out = run(tmp / "codec", tmp, *expected, timeout=150)
    want = [f"CODEC {v} {k} {n} {s}" for v in versions for k, (n, s) in expected.items()]
    require(out.splitlines() == want, "codec results: " + out[:350])
    return want


def main():
    data = dict(device=DEVICE, runtime=RUNTIME, xcode=run("xcodebuild", "-version").splitlines()[0])
    with tempfile.TemporaryDirectory(prefix="tmar-ios-") as work:
        tmp = Path(work).resolve()
        app = build(tmp, data)
        print("STAGE built", flush=True)
        simulate(app, tmp, data)
        data["journal"] = storage(tmp)
        data["interop"] = codec(tmp, ROOT.parents[2], {
            "route.gpx": (data["export"]["points"], data["export"]["segments"]),
            "small.gpx": (7, 4), "large0.gpx": (50000, 1), "large1.gpx": (1, 1)
        })
    data["temporaryRemoved"] = not tmp.exists()
    print("RESULT_native", json.dumps(data), flush=True)


if __name__ == "__main__":
    main()
