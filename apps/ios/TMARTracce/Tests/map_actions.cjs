"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function target() {
    const events = new Map();
    return {
        addEventListener(name, fn) { events.set(name, [...(events.get(name) || []), fn]); },
        dispatch(name, event) { for (const fn of events.get(name) || []) fn(event); },
        setAttribute() {},
        hasAttribute() { return false; },
        appendChild() {},
        classList: { toggle() {}, contains() { return false; } },
        querySelector() { return null; },
    };
}

function fixture() {
    const root = target();
    const document = target();
    const storage = new Map([["tmar.ios.satInit", "1"]]);
    const layers = {
        osm: { url: (z, x, y) => "https://a.basemaps.cartocdn.com/rastertiles/voyager/" + [z, x, y].join("/") + ".png" },
        osmStandard: {},
        sat: { url: () => "https://esri.invalid/tile.jpg" },
        ...Object.fromEntries(["osmHot","cyclosm","topo","esriTopo","esriStreet","esriHillshade","esriRelief","esriOceanBase","nav"]
            .map(id => [id, { url: () => "https://tiles.invalid/" + id }])),
    };
    const state = { mapLayer: "osm", forceOffline: true, opsecStrict: false, mapWaypoints: [] };
    const requests = [];
    let prompts = 0;
    const vpsRequests = [];
    let fallback = 0;
    let profileWritable = true;
    let storageWritable = true;
    let activeTool, closeTool;
    let clock = 0, nextTimer = 0;
    const timers = new Map();
    function advance(ms) {
        clock += ms;
        for (const [id, timer] of timers) {
            if (timer.at <= clock) {
                timers.delete(id);
                timer.callback();
            }
        }
    }
    const image = { decode: async () => {}, getAttribute: () => null, setAttribute() {} };
    const tile = {
        ...target(),
        dataset: { tkey: "map-test", xw: "1", y: "2", z: "3" },
        offsetTop: 0, offsetLeft: 0, isConnected: true,
        querySelector: name => name === "img.tile" ? image : null,
    };
    tile.classList.add = () => {};
    tile.classList.remove = () => {};
    root._mapTileGen = 1;
    root.getBoundingClientRect = () => ({ width: 400, height: 800 });
    root.querySelectorAll = name => name === ".tile-wrap" ? [tile] : [];
    document.documentElement = target();
    document.head = target();
    document.body = target();
    document.querySelector = () => null;
    document.createElement = () => target();
    document.getElementById = id => id === "miniMap" ? root : {
        sheet: { cssRules: [{ media: true, conditionText: "all", cssRules: [] }] },
    };
    const ctx = {
        state, document, navigator: { onLine: true }, Date, STORAGE_KEY: "waypoints",
        window: { ...target(), confirm: () => { prompts++; return false; },
            webkit: { messageHandlers: { tmarSatellite: { postMessage(key) {
                vpsRequests.push(key);
                return Promise.resolve("iVBORw0KGgo=");
            } } } } },
        atob, Blob, Uint8Array,
        localStorage: { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) },
        getOfflineTileLayer: id => layers[id], buildTileUrl: (layer, ...args) => layer.url(...args),
        setMapLayer: id => { state.mapLayer = id; },
        anchorLatLonForTileMapRender: () => null,
        mapClientToLatLonMap: (_root, _lat, _lon, _zoom, x, y) => ({ lat: y, lon: x }),
        normalizeLon: lon => ((lon + 180) % 360 + 360) % 360 - 180,
        latToTileY: (lat, zoom) => (90 - lat) * 2 ** zoom / 180,
        syncForceOfflineCheckbox() {},
        setSessionOffline: offline => { state.forceOffline = offline; },
        tileFetchAllowed: () => !state.forceOffline && !state.opsecStrict,
        hydrateMapTiles: async () => { fallback++; },
        getTileBlobByKey: async () => null,
        cacheTileFromDisplay: () => assert.fail("Direct tiles must not enter the offline archive"),
        fetch: async (url, opts) => {
            requests.push({ url, opts });
            return { ok: true, headers: { get: () => "image/png" }, blob: async () => ({}) };
        },
        URL: class extends URL { static createObjectURL() { return "blob:test"; } },
        monitorTileLoading() {},
        ensureMapWaypointsState() {},
        gisProfile: { writable: () => profileWritable },
        mapToolActivate(id, cleanup) { closeTool?.(); activeTool = id; closeTool = cleanup; },
        mapToolDeactivate(id) { if (activeTool === id) { closeTool(); activeTool = closeTool = null; } },
        waypointAdd(lat, lon, name, meta) {
            const previous = state.mapWaypoints.at(-1);
            if (previous && Math.abs(previous.lat - lat) < 1e-5 && Math.abs(previous.lon - lon) < 1e-5) return false;
            state.mapWaypoints.push({ id: "wp" + state.mapWaypoints.length, lat, lon, name, meta });
            if (storageWritable) storage.set("waypoints", JSON.stringify({ mapWaypoints: state.mapWaypoints }));
            return true;
        },
        renderMapWaypointsAll() {},
        MutationObserver: class { observe() {} },
        ResizeObserver: class { observe() {} },
        requestAnimationFrame: () => 1,
        setTimeout(callback, ms) {
            const id = ++nextTimer;
            timers.set(id, { callback, at: clock + ms });
            return id;
        },
        clearTimeout(id) { timers.delete(id); },
    };
    const source = fs.readFileSync(path.join(__dirname, "..", "Live.js"), "utf8");
    const monolith = fs.readFileSync(path.join(__dirname, "../../../../coordinate_converter Claude.html"), "utf8");
    const geodesic = monolith.slice(monolith.indexOf("function vincentyInverse("), monolith.indexOf("/* --- Range Rings"));
    vm.createContext(ctx);
    vm.runInContext("const DEG=Math.PI/180,RAD=180/Math.PI,WGS84={a:6378137,b:6356752.314245179,f:1/298.257223563};" +
        geodesic, ctx, { filename: "GIS geodesic" });
    const end = source.lastIndexOf("})();");
    assert.ok(end > 0);
    // Expose the injected script's state only in this VM. Production Live.js
    // remains byte-for-byte identical to the code in the signed app.
    const hooks = "window.test = { startMaps, setCartoKey, settleWaypoint, applyTrackActions, rangeBearingMeasure() { const origin=rangeActive && rangeTarget && waypointOrigin(Date.now()); return origin ? vincentyInverse(origin.lat,origin.lon,rangeTarget[0],rangeTarget[1]) : null; }, updateRangeGPS, rangeLocate:()=>rangeLocateRequested, takeRangeLocate() { const value=rangeLocateRequested; rangeLocateRequested=false; return value; }, position(p, valid) { pin=p; live=valid; }, locate:()=>waypointLocateRequested, pending:()=>!!pendingWaypoint };";
    vm.runInContext(source.slice(0, end) + hooks + source.slice(end), ctx, { filename: "Live.js" });
    ctx.window.test.startMaps();
    let actionID = 0;
    function actions(...kinds) {
        return kinds.map(kind => ({ id: ++actionID, kind, at: Date.now() }));
    }
    function send(kind) {
        ctx.window.test.applyTrackActions(actions(kind));
        ctx.window.test.settleWaypoint();
    }
    return {
        state, requests, send, actions, document, ctx,
        vpsRequests,
        profileWritable: value => { profileWritable = value; },
        storageWritable: value => { storageWritable = value; },
        prompts: () => prompts,
        fallback: () => fallback,
        tapMap(lon, lat, dragPixels = 0, heldMs = 0, detached = false) {
            const element = { isConnected: true, closest: selector => selector === ".tile-map" ? root : null };
            const touch = { identifier: 1, clientX: lon, clientY: lat };
            const tap = { isTrusted: true, target: element };
            root.dispatch("touchstart", { ...tap, touches: [touch], stopPropagation() {} });
            const end = { ...touch, clientX: lon + dragPixels };
            if (dragPixels) root.dispatch("touchmove", { ...tap, touches: [end], stopPropagation() {} });
            if (detached) element.isConnected = false;
            advance(heldMs);
            root.dispatch("touchend", { ...tap, touches: [], changedTouches: [end] });
        },
        storedWaypoints: () => JSON.parse(storage.get("waypoints") || "{}").mapWaypoints,
        render: () => ctx.hydrateMapTiles(root, state.mapLayer, layers[state.mapLayer], 3, 0, 0, 1),
    };
}

async function checkMaps() {
    const f = fixture();
    await f.render();
    assert.equal(f.requests.length, 0, "CARTO makes no anonymous tile requests");
    const carto = "https://a.basemaps.cartocdn.com/rastertiles/voyager/3/1/2.png";
    await assert.rejects(f.ctx.fetch(carto), /carto-key-required/);
    const testKey = "fixture&key+1";
    f.ctx.window.test.setCartoKey(testKey);
    await f.render();
    const [request] = f.requests;
    const url = new URL(request.url);
    assert.equal(url.origin + url.pathname, carto);
    assert.equal(url.searchParams.get("key"), testKey);
    assert.equal(request.opts.redirect, "error");
    assert.equal(request.opts.cache, "no-store");
    await f.ctx.fetch(carto, { mode: "cors", signal: "export-signal" });
    assert.equal(new URL(f.requests.at(-1).url).searchParams.get("key"), testKey, "legacy tile downloads are authenticated");
    assert.equal(f.requests.at(-1).opts.signal, "export-signal");
    const other = "https://basemaps.cartocdn.com.invalid/rastertiles/voyager/3/1/2.png";
    await f.ctx.fetch(other);
    assert.equal(f.requests.at(-1).url, other, "the key stays scoped to CARTO");
    f.ctx.window.test.setCartoKey("fixture-replacement");
    await f.render();
    assert.equal(new URL(f.requests.at(-1).url).searchParams.get("key"), "fixture-replacement");
    f.ctx.window.test.setCartoKey("");
    const beforeRemoval = f.requests.length;
    await f.render();
    assert.equal(f.requests.length, beforeRemoval, "removal stops authenticated tile requests");
    f.ctx.setMapLayer("sat");
    await f.render();
    assert.equal(f.requests.at(-1)?.url, "https://esri.invalid/tile.jpg");
    assert.equal(f.requests.at(-1).opts.credentials, "omit");
    assert.equal(f.requests.at(-1).opts.redirect, "error");
    assert.equal(f.state.forceOffline, true, "session-wide offline policy intact");
    f.ctx.setMapLayer("osmStandard");
    await f.render();
    assert.equal(f.requests.at(-1)?.url, "https://tile.openstreetmap.org/3/1/2.png");
    for (const id of ["osmHot", "cyclosm", "topo", "esriTopo", "esriStreet", "esriHillshade", "esriRelief", "esriOceanBase"]) {
        f.ctx.setMapLayer(id);
        await f.render();
        assert.equal(f.requests.at(-1)?.url, "https://tiles.invalid/" + id);
    }
    f.ctx.setMapLayer("nav");
    await f.render();
    assert.deepEqual(f.vpsRequests, ["nav/3/1/2"]);
    assert.equal(f.prompts(), 0, "switching basemaps never displays a confirmation");
    f.state.opsecStrict = true;
    assert.equal(f.state.opsecStrict, false, "the iPhone build ignores a restored OPSEC preference");
    await f.render();
    f.ctx.setMapLayer("topo");
    await f.render();
    assert.equal(f.requests.at(-1)?.url, "https://tiles.invalid/topo");
    assert.equal(f.vpsRequests.length, 2, "Navionics stays available while OPSEC is paused");
    const requests = f.requests.length;
    f.state.forceOffline = false;
    f.document.dispatch("change", {
        isTrusted: true,
        target: { id: "chkForceOffline", checked: true },
        stopImmediatePropagation() {},
    });
    assert.equal(f.state.forceOffline, true, "saved-only also disables an open online session");
    const fallback = f.fallback();
    await f.render();
    assert.equal(f.requests.length, requests, "saved-only mode");
    f.ctx.window.test.setCartoKey("fixture-offline");
    f.ctx.setMapLayer("osm");
    await f.render();
    assert.equal(f.requests.length, requests, "saved-only mode also blocks authenticated CARTO requests");
    assert.equal(f.fallback(), fallback, "saved-only mode bypasses the regular network loader");
}

function checkWaypoints() {
    const beforeStop = fixture();
    const [old] = beforeStop.actions("waypoint");
    beforeStop.ctx.window.test.applyTrackActions([old],old.at + 1);
    assert.equal(beforeStop.ctx.window.test.pending(), false, "native stop discards an earlier tap");
    assert.equal(beforeStop.ctx.window.test.locate(), false);

    const afterStop = fixture();
    afterStop.send("waypoint");
    assert.equal(afterStop.ctx.window.test.pending(), true);
    const [fresh] = afterStop.actions("waypoint");
    afterStop.ctx.window.test.applyTrackActions([fresh],fresh.at - 1);
    assert.equal(afterStop.ctx.window.test.pending(), true, "stop cancels the old request and starts the new one");
    assert.equal(afterStop.ctx.window.test.locate(), true);
    afterStop.ctx.window.test.position([3, 4, 4, Date.now()], true);
    afterStop.ctx.window.test.settleWaypoint();
    afterStop.ctx.window.test.applyTrackActions([fresh],fresh.at - 1);
    afterStop.ctx.window.test.settleWaypoint();
    assert.equal(afterStop.state.mapWaypoints.length, 1, "retry does not replay an acknowledged action");

    const together = fixture();
    together.ctx.window.test.position([3, 4, 4, Date.now()], true);
    together.ctx.window.test.applyTrackActions(together.actions("waypoint","waypoint"));
    together.ctx.window.test.settleWaypoint();
    assert.equal(together.state.mapWaypoints.length, 0, "two queued taps cancel even with a new fix");
    assert.equal(together.ctx.window.test.pending(), false);

    const waiting = fixture();
    waiting.ctx.window.test.position([1, 2, 4, Date.now() - 20_000], true);
    waiting.send("waypoint");
    assert.equal(waiting.ctx.window.test.locate(), true);
    assert.equal(waiting.state.mapWaypoints.length, 0, "stale GPS point");
    waiting.ctx.window.test.settleWaypoint();
    assert.equal(waiting.state.mapWaypoints.length, 0, "a stale fix cannot complete a pending save");
    waiting.ctx.window.test.position([3, 4, 4, Date.now()], true);
    waiting.ctx.window.test.settleWaypoint();
    waiting.ctx.window.test.settleWaypoint();
    assert.equal(waiting.state.mapWaypoints.length, 1, "save exactly once on first fix");
    assert.equal(waiting.ctx.window.test.pending(), false, "native GPS can stop after the fix");

    const cancelled = fixture();
    cancelled.send("waypoint");
    cancelled.send("waypoint");
    assert.equal(cancelled.ctx.window.test.pending(), false, "native GPS can stop after cancellation");
    cancelled.ctx.window.test.position([3, 4, 4, Date.now()], true);
    cancelled.ctx.window.test.settleWaypoint();
    assert.equal(cancelled.state.mapWaypoints.length, 0, "second tap cancels pending save");

    const readOnly = fixture();
    readOnly.profileWritable(false);
    readOnly.send("waypoint");
    assert.equal(readOnly.ctx.window.test.locate(), false, "read-only profile skips a GPS request");

    const f = fixture();
    f.ctx.window.test.position([3, 4, 4, Date.now()], true);
    f.send("waypoint");
    assert.equal(f.state.mapWaypoints.length, 1);
    const saved = f.state.mapWaypoints[0];
    assert.equal(saved.lat, 3);
    assert.equal(saved.lon, 4);
    f.ctx.window.test.position([5, 6, 4, Date.now()], true);
    f.profileWritable(false);
    f.send("waypoint");
    assert.equal(f.state.mapWaypoints.length, 1, "read-only profile blocks a quick waypoint");
    f.profileWritable(true);
    f.storageWritable(false);
    f.send("waypoint");
    assert.equal(f.state.mapWaypoints.length, 1, "failed write rolls back new waypoint");
    assert.equal(f.state.mapWaypoints[0], saved);
    f.state.mapWaypoints = Array(200).fill(saved);
    f.send("waypoint");
    assert.equal(f.state.mapWaypoints.length, 200, "a full archive preserves all existing waypoints");
}

function checkRangeBearing() {
    const f = fixture();
    f.state.viewCenter = { lat: 0, lon: 0 };
    f.send("range");
    assert.equal(f.ctx.window.test.takeRangeLocate(), true, "R/B requests navigation GPS when no fix is available");
    f.ctx.window.test.updateRangeGPS(true, false);
    f.ctx.window.test.updateRangeGPS(false, true);
    assert.equal(f.ctx.window.test.takeRangeLocate(), true, "R/B continues through an explicit recording pause");
    f.ctx.window.test.updateRangeGPS(false, true);
    assert.equal(f.ctx.window.test.rangeLocate(), false, "a manual GPS stop does not keep restarting location");
    f.tapMap(0.01, 0);
    assert.equal(f.ctx.window.test.rangeBearingMeasure(), null, "no measurement from a stale or absent GPS fix");
    f.ctx.window.test.position([0, 0, 4, Date.now()], true);
    const first = f.ctx.window.test.rangeBearingMeasure();
    assert.ok(first.distance > 1110 && first.distance < 1120);
    assert.ok(Math.abs(first.initialBearing - 90) < 0.1);
    f.ctx.window.test.position([0, 0.005, 4, Date.now()], true);
    const moved = f.ctx.window.test.rangeBearingMeasure();
    assert.ok(Math.abs(first.distance / 2 - moved.distance) < 0.01, "the target is fixed as the GPS moves");
    f.tapMap(0.005, 0.01, 5);
    assert.equal(f.ctx.window.test.rangeBearingMeasure().distance, moved.distance, "panning does not set the target");
    f.tapMap(0.005, 0.01);
    assert.ok(f.ctx.window.test.rangeBearingMeasure().initialBearing < 0.1, "a new tap replaces the target");
    assert.equal(f.state.mapWaypoints.length, 0, "measurement does not save a waypoint");
    f.tapMap(0.005, 0.01, 0, 999);
    assert.equal(f.state.mapWaypoints.length, 0, "releasing before one second does not save");
    f.tapMap(0.005, 0.01, 5, 1100);
    assert.equal(f.state.mapWaypoints.length, 0, "dragging the handle cancels the hold");
    assert.ok(f.ctx.window.test.rangeBearingMeasure().distance > 100_000, "dragging the handle moves the target");
    f.tapMap(0.005, 0.01);
    f.tapMap(0.005, 0.01, 0, 1000, true);
    assert.equal(f.state.mapWaypoints.length, 0, "a replaced map surface cancels the hold");
    f.tapMap(0.006, 0.01, 0, 1000);
    assert.equal(f.state.mapWaypoints.length, 1, "holding near the marker saves once");
    const [saved] = f.storedWaypoints();
    assert.deepEqual([saved.lat, saved.lon], [0.01, 0.005], "save the exact target, not the finger or the origin");
    assert.equal(saved.meta.from, "ios-gps-rb");
    f.send("target");
    assert.equal(f.state.mapWaypoints.length, 1, "the same target does not save twice with two gestures");
    assert.ok(f.ctx.window.test.rangeBearingMeasure().initialBearing < 0.1, "releasing does not move the saved target");
    f.send("range");
    assert.equal(f.ctx.window.test.rangeBearingMeasure(), null, "second tap on R/B closes the measurement");
    f.send("target");
    assert.equal(f.state.mapWaypoints.length, 1, "closing R/B clears the savable target");
    f.send("range");
    f.send("target");
    assert.equal(f.state.mapWaypoints.length, 1, "a target must be set before a button save");
    f.tapMap(0.005, 0.03);
    f.profileWritable(false);
    f.send("target");
    assert.equal(f.state.mapWaypoints.length, 1, "the contextual button respects a read-only archive");
    f.profileWritable(true);
    f.storageWritable(false);
    f.send("target");
    assert.equal(f.state.mapWaypoints.length, 1, "a failed button save preserves earlier waypoints");
    f.storageWritable(true);
    f.document.hidden = true;
    f.send("target");
    assert.equal(f.state.mapWaypoints.length, 1, "a hidden page cannot save a target");
    f.document.hidden = false;
    f.ctx.window.test.position(null, false);
    f.send("target");
    const savedByButton = f.storedWaypoints().at(-1);
    assert.equal(f.state.mapWaypoints.length, 2);
    assert.deepEqual([savedByButton.lat, savedByButton.lon, savedByButton.meta.from], [0.03, 0.005, "ios-gps-rb"]);
    f.ctx.window.test.position([0, 0.005, 4, Date.now()], true);
    assert.ok(f.ctx.window.test.rangeBearingMeasure().initialBearing < 0.1, "button saves without clearing the target");
    f.tapMap(0.005, 0.03, 0, 1000);
    assert.equal(f.state.mapWaypoints.length, 2, "the hold cannot duplicate the waypoint just saved by the button");
}

checkMaps().then(() => {
    checkWaypoints();
    checkRangeBearing();
    console.log("PASS iPhone map consent and quick GPS / R-B waypoint regression");
}).catch(error => {
    console.error(error);
    process.exitCode = 1;
});
