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
        osm: { url: () => "https://carto.invalid/tile.png" },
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
    let dialog;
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
    document.querySelector = selector => selector === ".tmar-waypoint-dialog[open]" && dialog?.open ? dialog : null;
    document.createElement = tag => {
        if (tag !== "dialog") return target();
        const fields = new Map(["distance", "bearing", "label"].map(name => [name, { value: "" }]));
        const error = {};
        const form = { ...target(), elements: { namedItem: key => fields.get(key) } };
        dialog = {
            ...target(),
            fields, error, form,
            showModal() { this.open = true; },
            close() { this.open = false; this.dispatch("close", {}); },
            remove() {},
            querySelector(selector) {
                if (selector === "form") return form;
                if (selector === "[data-error]") return error;
                return {};
            },
        };
        return dialog;
    };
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
        URL: { createObjectURL: () => "blob:test" },
        monitorTileLoading() {},
        ensureMapWaypointsState() {},
        gisProfile: { writable: () => profileWritable },
        waypointAdd(lat, lon, name, meta) {
            state.mapWaypoints.push({ id: "wp" + state.mapWaypoints.length, lat, lon, name, meta });
            if (storageWritable) storage.set("waypoints", JSON.stringify({ mapWaypoints: state.mapWaypoints }));
            return true;
        },
        renderMapWaypointsAll() {},
        MutationObserver: class { observe() {} },
        ResizeObserver: class { observe() {} },
        requestAnimationFrame: () => 1,
        setTimeout: () => 1,
        clearTimeout() {},
    };
    const source = fs.readFileSync(path.join(__dirname, "..", "Live.js"), "utf8");
    const monolith = fs.readFileSync(path.join(__dirname, "../../../../coordinate_converter Claude.html"), "utf8");
    const geodesic = monolith.slice(monolith.indexOf("function vincentyDirect("), monolith.indexOf("/* --- Range Rings"));
    vm.createContext(ctx);
    vm.runInContext("const DEG=Math.PI/180,RAD=180/Math.PI,WGS84={a:6378137,b:6356752.314245179,f:1/298.257223563};" +
        geodesic, ctx, { filename: "GIS geodesic" });
    const end = source.lastIndexOf("})();");
    assert.ok(end > 0);
    // Expose the injected script's state only in this VM. Production Live.js
    // remains byte-for-byte identical to the code in the signed app.
    const hooks = "window.test = { startMaps, settleWaypoint, position(p, valid) { pin=p; live=valid; }, locate:()=>waypointLocateRequested, pending:()=>!!pendingWaypoint };";
    vm.runInContext(source.slice(0, end) + hooks + source.slice(end), ctx, { filename: "Live.js" });
    ctx.window.test.startMaps();
    function button(dataset, isTrusted = true) {
        const element = { dataset };
        root.dispatch("click", { isTrusted, target: { closest: () => element }, stopImmediatePropagation() {} });
    }
    return {
        state, requests, button, document, ctx,
        vpsRequests,
        profileWritable: value => { profileWritable = value; },
        storageWritable: value => { storageWritable = value; },
        prompts: () => prompts,
        fallback: () => fallback,
        dialog: () => dialog,
        render: () => ctx.hydrateMapTiles(root, state.mapLayer, layers[state.mapLayer], 3, 0, 0, 1),
    };
}

async function checkMaps() {
    const f = fixture();
    await f.render();
    assert.equal(f.requests[0]?.url, "https://carto.invalid/tile.png", "the visible basemap loads on launch");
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
    assert.equal(f.fallback(), fallback, "saved-only mode bypasses the regular network loader");
}

function checkWaypoints() {
    const waiting = fixture();
    waiting.ctx.window.test.position([1, 2, 4, Date.now() - 20_000], true);
    waiting.button({ quickWaypoint: "here" });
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
    cancelled.button({ quickWaypoint: "here" });
    cancelled.button({ quickWaypoint: "here" });
    assert.equal(cancelled.ctx.window.test.pending(), false, "native GPS can stop after cancellation");
    cancelled.ctx.window.test.position([3, 4, 4, Date.now()], true);
    cancelled.ctx.window.test.settleWaypoint();
    assert.equal(cancelled.state.mapWaypoints.length, 0, "second tap cancels pending save");

    const readOnly = fixture();
    readOnly.profileWritable(false);
    readOnly.button({ quickWaypoint: "rb" });
    assert.equal(readOnly.ctx.window.test.locate(), false, "read-only profile skips a GPS request");

    const f = fixture();
    f.ctx.window.test.position([3, 4, 4, Date.now()], true);
    f.button({ quickWaypoint: "here" }, false);
    assert.equal(f.state.mapWaypoints.length, 0, "untrusted save");
    f.button({ quickWaypoint: "here" });
    assert.equal(f.state.mapWaypoints.length, 1);
    const saved = f.state.mapWaypoints[0];
    assert.equal(saved.lat, 3);
    assert.equal(saved.lon, 4);
    f.ctx.window.test.position([5, 6, 4, Date.now()], true);
    f.profileWritable(false);
    f.button({ quickWaypoint: "here" });
    assert.equal(f.state.mapWaypoints.length, 1, "read-only profile blocks a quick waypoint");
    f.profileWritable(true);
    f.storageWritable(false);
    f.button({ quickWaypoint: "here" });
    assert.equal(f.state.mapWaypoints.length, 1, "failed write rolls back new waypoint");
    assert.equal(f.state.mapWaypoints[0], saved);
    f.state.mapWaypoints = Array(200).fill(saved);
    f.button({ quickWaypoint: "here" });
    assert.equal(f.state.mapWaypoints.length, 200, "a full archive preserves all existing waypoints");
}

function checkRangeBearing() {
    const f = fixture();
    f.ctx.window.test.position([0, 179.999, 4, Date.now()], true);
    f.button({ quickWaypoint: "rb" });
    const d = f.dialog();
    assert.ok(d.open);
    d.fields.get("distance").value = "300,5";
    d.fields.get("bearing").value = "361";
    const submit = () => d.form.dispatch("submit", { preventDefault() {} });
    submit();
    assert.equal(f.state.mapWaypoints.length, 0, "invalid bearing");
    assert.ok(d.error.textContent);
    // The point is projected from the fix captured when the dialog opened.
    f.ctx.window.test.position([1, 1, 4, Date.now()], true);
    d.fields.get("bearing").value = "90";
    d.fields.get("label").value = "Oggetto";
    submit();
    assert.equal(d.open, false);
    const [point] = f.state.mapWaypoints;
    assert.equal(point.name, "Oggetto");
    assert.ok(Math.abs(point.lat) < 1e-7 && point.lon < -179.99, "east across the antimeridian from the captured fix");
}

checkMaps().then(() => {
    checkWaypoints();
    checkRangeBearing();
    console.log("PASS iPhone map consent and quick GPS / R-B waypoint regression");
}).catch(error => {
    console.error(error);
    process.exitCode = 1;
});
