"use strict";

const assert = require("node:assert/strict");
const { execFileSync, spawn } = require("node:child_process");
const { createHash } = require("node:crypto");
const fs = require("node:fs");
const http = require("node:http");
const https = require("node:https");
const os = require("node:os");
const path = require("node:path");
const { once } = require("node:events");
const { setTimeout: delay } = require("node:timers/promises");

const [nginx, openssl, edge] = process.argv.slice(2).map(file => path.resolve(file));
assert.ok(nginx && openssl, "Pass paths to the Nginx and OpenSSL executables");
const hist = "c2fa665f71a8b91f60046e8e09a345e011d625e1:docs/orchestrator/evidence/2026-11-09-gpt-routing-280/infra/nginx/";
const commonName = "goi-gis-https443.common.conf";
const locationsName = "goi-gis-https443.locations.conf";
const gisName = "coordinate_converter Claude.html";
const gisPath = "/coordinate_converter%20Claude.html";
const routes = [
    ["/assets/coverage-tiles.svg", "image/svg+xml", "881f1a0a5b5190428b68dced4869af5af6c2933f300afa3481632a287c2e935e"],
    ["/assets/measure-distance.svg", "image/svg+xml", "c16fe0ec3dfa190f276bb91e1b35743eda963d569f1ffd887e1cd17c471edd47"],
    ["/assets/measure-polygon.png", "image/png", "0023737969b9bd853684f90ef0398ae60cd1cc42ef0af0cd2c25d4ec02cc8675"],
    ["/assets/waypoint-map.png", "image/png", "cb894d71d47392fdfde43177d45994e648fae4555ca3b7b09749bab074021b8d"],
    ["/data/carto/igm/NOTICE.md", "text/plain; charset=utf-8", "5c9842ebd7d64fd88d19a7d54b2d780ffb3f86da53a474a224361b40ec9994f7"],
];
const pages = {
    337: ["02b5a7b80305057300b66047eaa940a59127281e", "40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960"],
    345: ["1ed89672d82b1e6c1fa552da537775c89cc4349f", "96170c2bb917d9d2eec1028618760a971fe2fcbeb6a6193c3c5272b71783d6ee"],
    "337E": ["3a2e866072057d498ca21e8138790c40ab681f44", "67a7f733c83b4641afba0f6d7b39e321df82b52e4c249ce209474f52d8ae9a6b"],
};

function blob(spec, digest) {
    const bytes = execFileSync("git", ["--no-lazy-fetch", "show", spec], { maxBuffer: 13_000_000 });
    assert.equal(createHash("sha256").update(bytes).digest("hex"), digest, spec);
    return bytes;
}

function listen(server) {
    server.listen(0, "127.0.0.1");
    return once(server, "listening").then(() => server.address().port);
}

function request(port, ca, route, method = "GET") {
    return new Promise((resolve, reject) => {
        const req = https.request({ hostname: "127.0.0.1", port, ca, path: route, method,
            agent: false, timeout: 5000 }, res => {
            const chunks = [];
            res.on("data", chunk => chunks.push(chunk));
            res.on("error", reject);
            res.on("end", () => resolve({
                status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks),
            }));
        });
        req.on("error", reject);
        req.on("timeout", () => req.destroy(new Error("HTTPS request timed out")));
        req.end();
    });
}

async function checkBrowser(edge, port, root) {
    const profile = path.join(root, "edge-profile");
    const browser = spawn(edge, ["--headless=new", "--user-data-dir=" + profile,
        "--remote-debugging-port=0", "--remote-debugging-address=127.0.0.1",
        "--no-first-run", "--no-default-browser-check", "--disable-background-networking",
        "--disable-sync", "--disable-extensions", "--disable-component-update",
        "--no-proxy-server", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1",
        "about:blank"],
    { windowsHide: true, stdio: "ignore" });
    let ws, closeBrowser;
    const pending = new Map();
    const origin = "https://127.0.0.1:" + port;
    try {
        let endpoint;
        for (let n = 0; n < 100 && !endpoint; n++) {
            try {
                const [port, target] = fs.readFileSync(path.join(profile, "DevToolsActivePort"), "utf8").trim().split(/\r?\n/);
                if (/^\d+$/.test(port) && /^\/devtools\/browser\/[0-9a-f-]+$/.test(target)) {
                    endpoint = "ws://127.0.0.1:" + port + target;
                }
            } catch (error) {
                if (error.code !== "ENOENT") throw error;
            }
            if (!endpoint) await delay(50);
        }
        assert.ok(endpoint, "Edge debugging endpoint unavailable");
        ws = new WebSocket(endpoint);
        await once(ws, "open");
        let id = 0;
        function call(method, params = {}, sessionId) {
            return new Promise((resolve, reject) => {
                const command = ++id;
                const timeout = setTimeout(() => {
                    pending.delete(command);
                    reject(new Error("CDP timeout: " + method));
                }, 10000);
                pending.set(command, { resolve, reject, timeout });
                ws.send(JSON.stringify({ id: command, method, params, sessionId }));
            });
        }
        closeBrowser = () => call("Browser.close");
        const blocked = [];
        ws.addEventListener("message", ({ data }) => {
            const message = JSON.parse(data);
            if (message.id) {
                const result = pending.get(message.id);
                if (!result) return;
                pending.delete(message.id);
                clearTimeout(result.timeout);
                if (message.error) result.reject(new Error(JSON.stringify(message.error)));
                else result.resolve(message.result);
            } else if (message.method === "Security.certificateError") {
                const { eventId, requestURL, errorType } = message.params;
                const permitsLabKey = new URL(requestURL).origin === origin && errorType === "ERR_CERT_AUTHORITY_INVALID";
                call("Security.handleCertificateError", { eventId, action: permitsLabKey ? "continue" : "cancel" },
                    message.sessionId).catch(() => {});
            } else if (message.method === "Fetch.requestPaused") {
                const { request, requestId } = message.params;
                const allowed = request.method === "GET" && new URL(request.url).origin === origin;
                if (!allowed) blocked.push(new URL(request.url).origin);
                const method = allowed ? "Fetch.continueRequest" : "Fetch.failRequest";
                const params = allowed ? { requestId } : { requestId, errorReason: "BlockedByClient" };
                call(method, params, message.sessionId).catch(() => {});
            }
        });
        const { targetId } = await call("Target.createTarget", { url: "about:blank" });
        const { sessionId } = await call("Target.attachToTarget", { targetId, flatten: true });
        const tab = (method, params) => call(method, params, sessionId);
        await tab("Page.enable");
        await tab("Security.enable");
        await tab("Security.setOverrideCertificateErrors", { override: true });
        await tab("Fetch.enable", { patterns: [{ urlPattern: "*", requestStage: "Request" }] });
        await tab("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, mobile: true, deviceScaleFactor: 1 });
        await tab("Page.addScriptToEvaluateOnNewDocument", {
            source: "window.geoAttempts=0;Object.defineProperty(navigator,'geolocation',{value:{getCurrentPosition(){geoAttempts++},watchPosition(){geoAttempts++;return 0},clearWatch(){}}})",
        });
        const loaded = new Promise(resolve => {
            ws.addEventListener("message", function waitForLoad({ data }) {
                const message = JSON.parse(data);
                if (message.sessionId !== sessionId || message.method !== "Page.loadEventFired") return;
                ws.removeEventListener("message", waitForLoad);
                resolve();
            });
        });
        const nav = await tab("Page.navigate", { url: origin + "/gis" });
        assert.equal(nav.errorText, undefined);
        await Promise.race([loaded, delay(10000, null, { ref: false }).then(() => { throw new Error("Page load timeout"); })]);
        const expression = "(" + (async function inspect(paths) {
            const images = [...document.images].filter(img => paths.includes(new URL(img.src, location.href).pathname));
            const icons = await Promise.all(paths.map(async route => {
                const image = new Image();
                image.src = route;
                await image.decode();
                return [route, image.naturalWidth];
            }));
            const notice = document.getElementById("cartoIgmAttributionNotes")?.textContent ?? "";
            const response = await fetch("/data/carto/igm/NOTICE.md");
            return { instructions: notice.includes("data/carto/igm/NOTICE.md"),
                notice: await response.text(), status: response.status, icons,
                appImages: images.filter(img => img.complete && img.naturalWidth > 0)
                    .map(img => new URL(img.src, location.href).pathname), geoAttempts };
        }).toString() + ")(" + JSON.stringify(routes.slice(0, 4).map(([route]) => route)) + ")";
        const inspect = await tab("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
        assert.equal(inspect.exceptionDetails, undefined, JSON.stringify(inspect.exceptionDetails));
        const result = inspect.result.value;
        assert.equal(result.geoAttempts, 0);
        assert.equal(result.instructions, true);
        assert.equal(result.status, 200);
        assert.equal(createHash("sha256").update(result.notice).digest("hex"), routes.at(-1)[2]);
        assert.equal(result.icons.length, 4);
        assert.ok(result.icons.every(([, width]) => width > 0));
        assert.ok(result.appImages.length > 0, "No icon from GIS markup loaded");
        console.log("PASS Edge GIS 345", JSON.stringify({ icons: result.icons, appImages: [...new Set(result.appImages)],
            notice: result.status, externalAttemptsBlocked: blocked.length, geoAttempts: result.geoAttempts }));
    } finally {
        if (browser.exitCode === null && browser.signalCode === null && closeBrowser) {
            const exited = once(browser, "exit");
            closeBrowser().catch(() => {});
            await Promise.race([exited, delay(2000)]);
        }
        if (ws) ws.close();
        for (const { timeout } of pending.values()) clearTimeout(timeout);
        if (browser.exitCode === null && browser.signalCode === null) {
            const exited = once(browser, "exit");
            browser.kill();
            await exited;
        }
    }
}

async function main() {
    const basePage = {};
    const files = new Map(routes.map(([route, mime, digest]) => [
        route, [blob(pages[337][0] + ":" + route.slice(1), digest), mime],
    ]));
    for (const [build, [ref, digest]] of Object.entries(pages)) {
        basePage[build] = blob(ref + ":" + gisName, digest);
    }
    let page = basePage[337];
    const routingBody = Buffer.from('{"fixture":"routing"}');
    const backend = http.createServer((req, res) => {
        const [bytes, mime] = (req.url === gisPath ? [page, "text/html"] : null)
            ?? (req.url === "/_routing/gh/info" ? [routingBody, "application/json"] : null)
            ?? files.get(req.url) ?? [];
        if (!bytes) {
            res.writeHead(404).end();
            return;
        }
        res.writeHead(200, { "Content-Type": mime, "Content-Length": bytes.length });
        res.end(req.method === "HEAD" ? undefined : bytes);
    });
    const temp = fs.realpathSync(os.tmpdir());
    const root = fs.mkdtempSync(path.join(temp, "gis-assets-tls-"));
    let child;
    try {
        const upstream = await listen(backend);
        const probe = http.createServer();
        const port = await listen(probe);
        await new Promise(resolve => probe.close(resolve));
        execFileSync(openssl, ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "1",
            "-subj", "/CN=127.0.0.1", "-addext", "subjectAltName=IP:127.0.0.1",
            "-out", "cert.pem", "-keyout", "key.pem"], { cwd: root, stdio: "ignore" });
        const ca = fs.readFileSync(path.join(root, "cert.pem"));
        fs.writeFileSync(path.join(root, commonName), blob(hist + commonName,
            "35702da28f71a7ab59574784af6ed1dc430e60d80c26e4bd8f31f31284f0f5c5").toString()
            .replaceAll("error_log /dev/null", "error_log logs/quiet.log"));
        const local = input => input.replaceAll("/etc/nginx/snippets/", "")
            .replaceAll("error_log /dev/null", "error_log logs/quiet.log")
            .replaceAll("100.99.54.93:8000", "127.0.0.1:" + upstream)
            .replaceAll("127.0.0.1:18080", "127.0.0.1:" + upstream);
        fs.writeFileSync(path.join(root, locationsName), local(blob(hist + locationsName,
            "f01bba43f03d3b90aa35da4f70cd60d9ef7b1e75b8b4084796197abf938e9ab6").toString()));
        fs.writeFileSync(path.join(root, "assets.conf"), local(fs.readFileSync(path.join(__dirname, "assets.conf"), "utf8")));
        fs.mkdirSync(path.join(root, "logs"));
        fs.mkdirSync(path.join(root, "temp"));

        async function stop() {
            if (!child) return;
            if (child.exitCode === null && child.signalCode === null) {
                const exited = once(child, "exit");
                child.kill();
                await exited;
            }
            child = undefined;
        }

        async function gateway(withAssets) {
            await stop();
            fs.writeFileSync(path.join(root, "lab.conf"), [
                "daemon off; master_process off; error_log stderr notice;",
                "events { worker_connections 64; }",
                "http { access_log off; server { listen 127.0.0.1:" + port + " ssl;",
                "ssl_certificate cert.pem; ssl_certificate_key key.pem;",
                "include " + locationsName + ";",
                withAssets ? "include assets.conf;" : "",
                "location / { return 404; } } }",
            ].join("\n"));
            const args = ["-p", root.replaceAll("\\", "/") + "/", "-c", "lab.conf"];
            execFileSync(nginx, [...args, "-t"], { cwd: root });
            child = spawn(nginx, args, { cwd: root, windowsHide: true, stdio: "ignore" });
            for (let attempt = 0; attempt < 50; attempt++) {
                try {
                    const res = await request(port, ca, "/_routing/gh/info");
                    assert.equal(res.status, 200);
                    assert.deepEqual(res.body, routingBody);
                    return;
                } catch (error) {
                    if (error.code !== "ECONNREFUSED" || child.exitCode !== null) throw error;
                    await delay(40);
                }
            }
            throw new Error("Local Nginx did not start");
        }

        async function checkPage(expected) {
            const result = await request(port, ca, "/gis");
            assert.equal(result.status, 200);
            assert.deepEqual(result.body, expected);
        }

        await gateway(false);
        await checkPage(basePage[337]);
        for (const [route] of routes) assert.equal((await request(port, ca, route)).status, 404);
        await gateway(true);
        for (const [build, bytes] of Object.entries(basePage)) {
            page = bytes;
            await checkPage(bytes);
            for (const [route] of routes) {
                const [expected, mime] = files.get(route);
                const got = await request(port, ca, route);
                assert.equal(got.status, 200);
                assert.equal(got.headers["content-type"], mime);
                assert.deepEqual(got.body, expected);
                const head = await request(port, ca, route, "HEAD");
                assert.equal(head.status, 200);
                assert.equal(head.body.length, 0);
                assert.equal(Number(head.headers["content-length"]), expected.length);
            }
            console.log("PASS", build, "HTML, five resource GETs and five HEADs via verified TLS");
        }
        if (edge) {
            page = basePage[345];
            await checkBrowser(edge, port, root);
        }
        for (const [route] of routes) {
            assert.equal((await request(port, ca, route + "?v=1")).status, 400);
            assert.equal((await request(port, ca, route, "POST")).status, 403);
        }
        for (const route of ["/assets/missing.png", "/data/carto/igm/OTHER.md"]) {
            assert.equal((await request(port, ca, route)).status, 404);
        }
        page = basePage[337];
        await gateway(false);
        await checkPage(basePage[337]);
        for (const [route] of routes) assert.equal((await request(port, ca, route)).status, 404);
        console.log("PASS restored baseline routes; routing info available throughout");
    } finally {
        if (child && child.exitCode === null && child.signalCode === null) {
            const exited = once(child, "exit");
            child.kill();
            await exited;
        }
        if (backend.listening) await new Promise(resolve => backend.close(resolve));
        assert.equal(path.dirname(fs.realpathSync(root)), temp);
        assert.ok(path.basename(root).startsWith("gis-assets-tls-"));
        try {
            fs.rmSync(root, { recursive: true, force: true, maxRetries: 2, retryDelay: 250 });
        } catch (error) {
            console.error("Local laboratory cleanup failed:", error.code, root);
            process.exitCode = 1;
        }
    }
}

main().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
