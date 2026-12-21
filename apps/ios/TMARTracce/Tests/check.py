"""Run with system Python on a Mac with Xcode. No physical device or Apple account."""
import hashlib
import json
import plistlib
import re
import secrets
import shutil
import sqlite3
import subprocess
import sys
import tempfile
import time
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BID = "it.tmar.gis.tracce"
DEVICE = "com.apple.CoreSimulator.SimDeviceType.iPhone-12-Pro-Max"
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


def select_runtime(runtimes):
    compatible = []
    for runtime in runtimes:
        identifier = runtime.get("identifier", "")
        match = re.fullmatch(r"com\.apple\.CoreSimulator\.SimRuntime\.iOS-(\d+(?:-\d+)*)", identifier)
        if not match or not runtime.get("isAvailable"):
            continue
        version = tuple(map(int, match[1].split("-")))
        if version >= (18,) and any(d.get("identifier") == DEVICE for d in runtime.get("supportedDeviceTypes", [])):
            compatible.append((version, identifier))
    if not compatible:
        raise SystemExit("Manca un runtime iOS 18 o successivo compatibile con iPhone 12 Pro Max. "
                         "Nessun simulatore creato. Usa --local per le verifiche senza simulatore.")
    return max(compatible)[1]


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


def build(tmp, data, *, local):
    project = tmp / "Project/apps/ios/TMARTracce"
    project.mkdir(parents=True)
    html = ROOT.parents[2] / "coordinate_converter Claude.html"
    require(hashlib.sha256(html.read_bytes()).hexdigest() ==
            "96170c2bb917d9d2eec1028618760a971fe2fcbeb6a6193c3c5272b71783d6ee", "GIS digest")
    shutil.copyfile(html, project.parents[2] / html.name)
    for f in [*SOURCES, ROOT / "Info.plist", ROOT / "Live.js", ROOT / "TMARTracce.xcodeproj/project.pbxproj"]:
        dst = project / f.relative_to(ROOT)
        dst.parent.mkdir(exist_ok=True)
        shutil.copyfile(f, dst)
    shutil.copytree(ROOT / "Assets.xcassets", project / "Assets.xcassets")
    platforms = [("iOS", "iphoneos")]
    if not local:
        platforms.append(("iOS Simulator", "iphonesimulator"))
    for platform, sdk in platforms:
        out = run("xcodebuild", "-quiet", "-project", "TMARTracce.xcodeproj", "-scheme", "TMARTracce",
                  "-configuration", "Release", "-destination", "generic/platform=" + platform,
                  "-derivedDataPath", tmp / "build", "CODE_SIGNING_ALLOWED=NO", "CODE_SIGNING_REQUIRED=NO",
                  "COMPILER_INDEX_STORE_ENABLE=NO", "build", cwd=project, timeout=300)
        require("warning:" not in out, "\n".join(line[:430] for line in out.splitlines() if "warning:" in line)[:1500])
        app = tmp / "build/Build/Products" / ("Release-" + sdk) / "TMARTracce.app"
        plist = plistlib.loads((app / "Info.plist").read_bytes())
        data["version"] = [plist["CFBundleShortVersionString"], plist["CFBundleVersion"]]
        require(plist["UIBackgroundModes"] == ["location"] and plist["CFBundleIdentifier"] == BID, "plist")
        require("NSLocationWhenInUseUsageDescription" in plist and not any("Always" in k for k in plist), "permission")
        require((app / html.name).read_bytes() == html.read_bytes(), "bundled GIS")
        require((app / "Live.js").read_bytes() == (ROOT / "Live.js").read_bytes(), "map layer")
        binary = (app / "TMARTracce").read_bytes()
        require(b"TMAR_SIM_QA" not in binary and b"export.gpx" not in binary, "driver in Release")
        data[sdk] = "RELEASE_UNSIGNED_OK"
    if local:
        return None
    qa = tmp / "TMARTracce.app"
    shutil.copytree(app, qa)
    run("xcrun", "--sdk", "iphonesimulator", "swiftc", "-swift-version", "5", "-parse-as-library",
        "-target", "arm64-apple-ios18.0-simulator", "-sdk", run("xcrun", "--sdk", "iphonesimulator", "--show-sdk-path"),
        "-module-cache-path", tmp / "cache", "-warnings-as-errors", "-D", "TMAR_SIM_QA",
        *SOURCES, ROOT / "Tests/Driver.swift", "-o", qa / "TMARTracce", timeout=240)
    return qa


def trial(uid, app, tmp, data, map_only):
    sim("bootstatus", uid, "-b", timeout=210)
    sim("install", uid, app)
    sim("privacy", uid, "revoke", "location", BID)

    real = sys.argv[1:] == ["--satellite"]

    def launch():
        return sim("launch", uid, BID, "-AppleLanguages", "(it)", "-AppleLocale", "it_IT", *(["-TMARRealTiles"] if real else [])).split(": ")[-1]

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
        if expected is None:
            return json.loads(ack.read_text())
        require(ack.read_text() == expected, f"{value} {ack.read_text()} expected {expected}")

    def layer(n, live, *, follow=True, segments=None, distinct=False):
        last = {}
        def ready():
            nonlocal last
            last = command("map", None)
            return (last.get("layer") and last.get("controls") and last.get("initialized")
                    and last.get("geoDisabled") and last.get("offline") and not last.get("network")
                    and last.get("count", -1) >= n and last.get("live") is live and last.get("follow") is follow
                    and (not live or last["visible"] and last["blue"] > 0)
                    and (not distinct or last["cyan"] > 0)
                    and (segments is None or last["segments"] == segments))
        try:
            wait_for(ready, 18)
        except TimeoutError:
            print("LAST MAP STATE", json.dumps(last), flush=True)
            raise
        return last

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

    if real:
        def visible(provider, key="downloaded"):
            last = {}
            report=0
            def probe():
                nonlocal last, report
                last = command("map", None)
                if time.monotonic()>report:
                    report=time.monotonic()+5
                    print("PROBE", [last.get(k) for k in ("nativeResult","jsError","selected","downloaded","cached","pending")], flush=True)
                return (not last.get("autoButton") and last.get("geoDisabled") and last.get("selected")==provider
                        and last.get(key,0)>0 and not last.get("missing") and not last.get("pending"))
            try:
                wait_for(probe, 42)
            except TimeoutError:
                print("TILE STATE", last, flush=True)
                raise
            print("TILE OK", provider, key, last[key], last["zoom"], flush=True)
            return last
        command("state","idle")
        first = visible("gsat")
        command("bsat",None)
        bing = visible("bsat")
        require(not bing["network"] and not first["network"], "unexpected web traffic")
        command("zoom",None)
        zoom = visible("bsat")
        require(zoom["zoom"]>bing["zoom"],"zoom in")
        command("minus",None)
        visible("bsat","cached")
        command("saved",None)
        saved = visible("bsat","cached")
        require(saved["savedOnly"] and saved["downloaded"]==0,"saved only")
        sim("terminate",uid,BID)
        launch()
        command("state","idle")
        again=visible("bsat","cached")
        require(again["savedOnly"] and again["downloaded"]==0,"offline after reopen")
        data["satellite"]=[first["downloaded"],bing["downloaded"],zoom["downloaded"],again["cached"]]
        return

    def wait_panel(opened):
        def matches():
            p = command("map", None)
            return p if (p.get("initialized") and p.get("controls") and p.get("railButton") and p.get("trackOpen") is opened and
                         p.get("toolsEnabled") is not opened and (p["mapTop"] <= 5) == opened) else False
        return wait_for(matches)

    def full_map(active, show_panel=False):
        last = {}
        def ready():
            nonlocal last
            last = command("map", None)
            if not (last.get("fullControl") and last.get("fullActive") is active and
                    last.get("nativeFull") is active and last.get("hiddenStatus") is active):
                return False
            if active and (last["bottomTools"] or last["toolsEnabled"] or last["railButton"] or last["railVisible"] or last["mapTop"]>5):
                return False
            if not active and (not last["railButton"] or last["trackOpen"] != show_panel or last["toolsEnabled"] == show_panel):
                return False
            return last
        try:
            return wait_for(ready)
        except TimeoutError:
            print("FULL MAP", json.dumps(last),flush=True)
            raise

    def check_rail(p, visible):
        dims = [p.get(k) for k in ("windowWidth","mapWidth","clearToggle","toggleTop","blocked")]
        require(dims[0] and dims[1] and abs(dims[0]-dims[1]) <= 1 and dims[2],
                "map must reach both sides with switch clear of system UI " + str(dims))
        data["fullWidth"] = dims[:3]
        require(p.get("railButton") and p.get("railMatches") and p.get("railVisible") is visible,
                "rail state " + str({k:p.get(k) for k in ("railButton","railMatches","railVisible","exception")}))
        if not visible:
            require(not p["labels"] and not p["layersOpen"], "controls must not cover map")
        return p

    command("state", "idle")
    if map_only:
        wait_panel(False)
        wait_for(lambda: command("map",None).get("railButton"))
        command("reload-local", "reloaded")
        wait_panel(False)
        wait_for(lambda: command("map",None).get("railButton"))
        require(count() == 0, "local reload must not start REC")
        data["localReload"] = True
        check_rail(command("map",None),True)
        require(command("layers", None)["layersOpen"], "layers menu")
        check_rail(command("rail",None),False)
        command("expand", "idle")
        check_rail(wait_panel(True),False)
        require(count() == 0, "opening panel must not start REC")
        command("shrink", "idle")
        wait_panel(False)
    command("start", "idle-error")
    if map_only:
        wait_panel(True)
    require(count() == 0 and not query("SELECT id FROM tracks"), "denied must remain idle")
    data["denied"] = True
    sim("terminate", uid, BID)
    sim("privacy", uid, "grant", "location", BID)
    sim("location", uid, "start", "--speed=4", "--interval=1", "0.001,0.001", "0.001,0.035", "0.015,0.045")
    pid = launch()
    command("state", "idle")
    if map_only:
        idle = wait_panel(False)
        wait_for(lambda: command("map",None).get("railButton"))
        check_rail(command("map",None),False)
        check_rail(command("rail",None),True)
        data["railRestart"] = True
        full_map(False)
        command("fullscreen",None)
        blank = full_map(True)
        require(blank["mapHeight"]>idle["mapHeight"] and count()==0, "fullscreen idle")
        command("fullscreen",None)
        check_rail(full_map(False),True)
        sim("io", uid, "screenshot", tmp / "idle.png")
        data["idleMinimized"] = idle["mapHeight"]
    command("start", "running")
    wait_for(lambda: count() >= 4, 38)
    data["foreground"] = count()
    progress("foreground")
    probe = layer(4, True, segments=1)
    print("MAP FIRST", json.dumps(probe), flush=True)
    sim("io", uid, "screenshot", tmp / "recording.png")
    require(all(probe.get(k) for k in ("compact","icon","gps","singleZoom")), "touch controls")
    require({"Livelli","Zoom +","Zoom −","Zoom area","Livello","Misura","Traccia","Poligoni",
             "Waypoint","GPS"}.issubset(probe["labels"]), "desktop captions")
    require({"R&B","R/B","Nuovo punto","Ricentra"}.isdisjoint(probe["labels"]), "REC shortcuts on rail")
    if map_only:
        require(probe.get("trackOpen") and not probe["toolsEnabled"] and probe["mapTop"] <= 5, "rec panel slot")
        initial = count()
        command("shrink", "running")
        def exposed():
            p = command("map", None)
            return p if not p.get("trackOpen") and p.get("toolsEnabled") and p.get("visible") and p.get("layer") else False
        reduced = wait_for(exposed)
        print("REDUCED", reduced["mapTop"], reduced["mapHeight"], flush=True)
        wait_for(lambda: count() >= initial+3)
        sim("io", uid, "screenshot", tmp / "reduced.png")
        require(reduced["mapHeight"]>probe["mapHeight"], "minimum map area")
        command("expand", "running")
        # WebKit can receive the panel flag before SwiftUI finishes resizing its viewport.
        def restored_bounds():
            p = command("map",None)
            return p.get("trackOpen") and p.get("mapHeight")==probe["mapHeight"]
        wait_for(restored_bounds)
        restored = layer(initial+3,True,segments=1)
        require(not restored["toolsEnabled"] and restored["mapTop"]<=5 and
                restored["mapHeight"]==probe["mapHeight"], "REC restored")
        data["trackPanel"] = [probe["mapHeight"], reduced["mapHeight"], restored["mapHeight"], count()-initial]
        check_rail(command("rail",None),False)
    command("drag", None)
    dragged = layer(4, True, follow=False)
    if map_only:
        check_rail(dragged,False)
        check_rail(command("rail",None),True)
    command("center", "running")
    layer(4, True)
    zoomed = command("zoom", None)
    require(zoomed.get("zoom", 0) > probe["zoom"], "zoom")
    require(command("minus",None)["zoom"]==probe["zoom"], "minus")
    require(command("zoom",None)["zoom"]==zoomed["zoom"], "plus again")
    focused = layer(10, True, segments=1, distinct=True)
    print("MAP FOCUS", json.dumps(focused), flush=True)
    data["firstMap"] = [probe["count"], focused["count"], probe["zoom"], focused["zoom"]]
    data["gesture"] = True
    if map_only:
        require(focused["arrow"] and focused["readout"] and focused["missing"], "moving GPS / missing tiles")
        command("pause", "paused")
        n = count()
        gone = layer(n, False, segments=1)
        require(gone["gray"] and gone["readout"], "paused readout")
        command("tiles", None)
        def cached():
            p = command("map", None)
            return p if p.get("cached", 0) and not p["missing"] and p["readout"] else False
        local = wait_for(cached)
        data["offlineTiles"] = local["cached"]
        command("shrink", "paused")
        wait_panel(False)
        command("start", "running")
        wait_panel(True)
        data["autoExpand"] = ["start", "resume"]
        resumed = layer(n+4, True, segments=2)
        require(resumed["readout"] and resumed["cached"] and not resumed["missing"], "resumed on cached tiles")
        sim("io", uid, "screenshot", tmp / "returned.png")
        command("fullscreen",None)
        full_map(True)
        before = count()
        wait_for(lambda: count() >= before+2)
        nav = layer(before+2, True, segments=2)
        require(nav["fullActive"] and nav["readout"] and nav["mapHeight"]>resumed["mapHeight"] and
                nav["zoom"]==resumed["zoom"] and nav["fullControl"],"fullscreen live")
        sim("io",uid,"screenshot",tmp/"full.png")
        command("fullscreen",None)
        check_rail(full_map(False, True),True)
        data["fullScreen"] = [resumed["mapHeight"],nav["mapHeight"],nav["hiddenStatus"]]
        command("shrink", "running")
        check_rail(wait_panel(False),True)
        sim("io", uid, "screenshot", tmp / "rail-open.png")
        check_rail(command("rail",None),False)
        sim("io", uid, "screenshot", tmp / "rail-closed.png")
        command("fullscreen",None)
        full_map(True)
        sim("launch", uid, "com.apple.Preferences")
        time.sleep(4)
        sim("io", uid, "screenConfig", "--display=internal", "power", "off")
        try:
            time.sleep(2)
            a, n = bg(), count()
            time.sleep(20)
            data["combined"] = dict(seconds=20, committed=count()-n, background=bg()-a)
        finally:
            sim("io", uid, "screenConfig", "--display=internal", "power", "on")
        require(pid == launch(), "process changed")
        end = layer(count(), True, segments=2)
        require(end["readout"] and end["arrow"] and data["combined"]["background"] >= 15, "return readout")
        require(end["fullActive"] and end["readout"], "fullscreen must survive background REC")
        full_map(True)
        command("fullscreen",None)
        end = full_map(False)
        require(not end["trackOpen"] and end["toolsEnabled"], "manual collapse must survive background REC")
        check_rail(end,False)
        check_rail(command("rail",None),True)
        data["railDuringREC"] = True
        data["manualCollapsePreserved"] = True
        data["returned"] = end["count"]
        command("finish", "idle")
        archived = layer(count(), False, segments=2)
        require(archived["readout"] and archived["gray"] and not archived["blue"], "archive")
        command("hide", "idle")
        clear = layer(0, False, segments=0)
        require(not clear["hasLabel"] and not clear["blue"] and not clear["gray"], "clear GPS layer")
        command("select", "idle")
        layer(count(), False, segments=2)
        command("locate", "locating")
        seen = layer(count(), True, segments=2)
        require(seen["readout"] and seen["arrow"], "navigation with reference")
        data["gpsReadout"] = True
        data["missingTileWarning"] = True
        data["savedTrackNavigation"] = True
        data["externalResourcesObserved"] = seen["network"]
        require(not seen["trackOpen"], "GPS without recording must not force REC panel")
        command("pause", "idle")
        command("expand", "idle")
        wait_panel(True)
        sim("launch", uid, "com.apple.Preferences")
        time.sleep(3)
        require(pid == launch(), "process changed on idle return")
        wait_panel(False)
        data["idleReturnMinimized"] = True
        progress("map-only")
        return
    sim("launch", uid, "com.apple.Preferences")
    time.sleep(3)
    a, n = bg(), count()
    time.sleep(22)
    data["switch"] = dict(seconds=22, committed=count() - n, background=bg() - a)
    progress("preferences")
    require(pid == launch(), "process changed")
    command("state", "running")
    data["returnMap"] = layer(count(), True, segments=1, distinct=True)["count"]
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
        resume = layer(count(), True, segments=1, distinct=True)
        data["mapAfterLock"] = resume["count"]
        sim("io", uid, "screenshot", tmp / "returned.png")
    command("pause", "paused")
    n = count()
    time.sleep(4)
    require(count() == n, "points during pause")
    require(layer(n, False, segments=1)["gray"] > 0, "paused must show last-known fix")
    command("locate", "locating")
    require(layer(n, True, segments=1)["count"] == n, "paused track with a fresh map fix")
    require(count() == n and query("SELECT saved,recording,n FROM tracks") == [(0, 0, n)],
            "finding a map fix must neither resume nor write to the paused track")
    command("pause", "paused")
    require(count() == n, "stopping map GPS must leave the paused track intact")
    data["locateWhilePaused"] = True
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
    data["recoveredMap"] = layer(n, False, segments=2)["count"]
    command("start", "running")
    wait_for(lambda: count() >= n + 3)
    command("finish", "idle")
    n = count()
    time.sleep(3)
    require(count() == n and query("SELECT saved,recording,n FROM tracks") == [(1, 0, n)], "saved state")
    command("export", "idle")
    saved = layer(n, False, segments=3)
    require(saved["gray"] > 0 and saved["count"] == n, "archived map")
    command("hide", "idle")
    require(layer(0, False, segments=0)["count"] == 0, "clear overlay")
    command("select", "idle")
    layer(n, False, segments=3)
    command("locate", "locating")
    live = layer(n, True, segments=3)
    require(live["count"] == n and count() == n, "locate only")
    data["locateAlongSaved"] = True
    sim("launch", uid, "com.apple.Preferences")
    time.sleep(5)
    launch()
    command("state", "idle")
    layer(n, False, segments=3)
    require(count() == n, "must not store live position without REC")
    data["locateStopsInBackground"] = True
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


def simulate(app, tmp, data, map_only=False):
    require(shutil.disk_usage(tmp).free > 3 * 1024**3, "disk")
    before = devices()
    uid = sim("create", NAME, DEVICE, data["runtime"])
    require(re.fullmatch("[0-9A-Fa-f-]{36}", uid) and uid not in before, "new simulator")

    def ours():
        return devices().get(uid, ())[:2] == (data["runtime"], NAME)

    try:
        require(ours(), "identity")
        trial(uid, app, tmp, data, map_only)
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
    if sys.argv[1:] not in ([], ["--local"], ["--map"], ["--satellite"], ["--web-map"]):
        raise SystemExit("Uso: check.py [--local | --map | --satellite | --web-map]")
    if sys.argv[1:] == ["--web-map"]:
        html = ROOT.parents[2] / "coordinate_converter Claude.html"
        require(hashlib.sha256(html.read_bytes()).hexdigest() ==
                "96170c2bb917d9d2eec1028618760a971fe2fcbeb6a6193c3c5272b71783d6ee", "GIS HTML")
        with tempfile.TemporaryDirectory(prefix="tmar-web-map-") as work:
            tmp = Path(work)
            run("xcrun", "swiftc", "-warnings-as-errors", "-module-cache-path", tmp / "cache",
                ROOT / "Tests/WebMap.swift", "-o", tmp / "map", timeout=180)
            old_script = tmp / "Live-019.js"
            old_script.write_bytes(subprocess.check_output(
                ["git", "--no-lazy-fetch", "show",
                 "f49c04d681aa68cb670603b836abd463124b7081:apps/ios/TMARTracce/Live.js"],
                cwd=ROOT.parents[2], timeout=20))
            result = run(tmp / "map", html, ROOT / "Live.js", old_script, timeout=40)
            require(result == "MAP_WEBKIT_PASS portrait landscape legacy-waypoints paused-waypoint reopen clear zoom",
                    "map viewport, iOS 0.19 waypoints, paused GPS save, reopening, reset and zoom")
            print(result)
        return
    local = sys.argv[1:] == ["--local"]
    data = {"mode": sys.argv[1].lstrip("-") if sys.argv[1:] else "full"}
    if not local:
        data["runtime"] = select_runtime(json.loads(sim("list", "runtimes", "-j"))["runtimes"])
        data["device"] = DEVICE
    data["xcode"] = run("xcodebuild", "-version").splitlines()[0]
    with tempfile.TemporaryDirectory(prefix="tmar-ios-") as work:
        tmp = Path(work).resolve()
        app = build(tmp, data, local=local)
        print("STAGE built", flush=True)
        only = sys.argv[1:] in (["--map"], ["--satellite"])
        if not local:
            simulate(app, tmp, data, map_only=only)
        if not only:
            data["journal"] = storage(tmp)
            expected = {"small.gpx": (7, 4), "large0.gpx": (50000, 1), "large1.gpx": (1, 1)}
            if not local:
                expected["route.gpx"] = (data["export"]["points"], data["export"]["segments"])
            data["interop"] = codec(tmp, ROOT.parents[2], expected)
    data["temporaryRemoved"] = not tmp.exists()
    print("RESULT_native", json.dumps(data), flush=True)


if __name__ == "__main__":
    main()
