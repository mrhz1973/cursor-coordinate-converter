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

const [nginx, openssl] = process.argv.slice(2).map(file => path.resolve(file));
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
        fs.rmSync(root, { recursive: true, force: true });
    }
}

main().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
