"""Build341 candidate branch only. Assemble a private Mac lab copy and test TLS.

Run from the v2 directory of a clean, synchronized canonical checkout.
Never imports an approval, changes a production pin or opens a remote socket
except for Git verification of the two repository refs.
"""
from dataclasses import asdict
import http.client
import json
import os
from pathlib import Path
import shutil
import ssl
import stat
import sys
import tempfile

from origin import LabServer, PINS, Snapshot, model as m, static, test_snapshot
from test_origin import running, contexts
from git_authority import GitAuthority, CANONICAL_URL
import prepare_artifact as prep
from prepare_v2_local import REPO, populate, snapshot, verify, write_new

BASE = "1bb37c5520874126e9f01e4ea7b1231e7c9fe845"
BRANCH = "refs/heads/candidate/gis-v2-offline-341"
CANDIDATE = m.Identity("834dd3f4a20f3c63f3a6ba1434c7b9b30854f640",
                       "af89071bb5dcd35b7c2016a49b9f118c73432c16",
                       "d4c3692e985c2f7248d32e9817048249a7c68979715ae29fbf04b0cfb545118b",
                       11563702, 341, "GIS-V2-NET-CONSENT-A")
BASE_BLOB = "1fb4fb96af8e3dc706c98a273129e1773e2a22b5"
BASE_SHA = "305d1e9939aec320413a36f03baefdacff308d0793db15f89adf20a426ba0608"


def refs():
    main = GitAuthority(REPO).fresh_main()
    for args, want in [
        (("remote", "get-url", "--all", "origin"), CANONICAL_URL),
        (("branch", "--show-current"), "main"),
        (("rev-parse", "HEAD"), main),
        (("rev-parse", "origin/main"), main),
        (("status", "--porcelain"), ""),
        (("rev-parse", "origin/" + BRANCH.removeprefix("refs/heads/")), CANDIDATE.source_commit),
        (("-c", "http.sslVerify=true", "-c", "http.followRedirects=false",
          "ls-remote", "--exit-code", CANONICAL_URL, BRANCH), CANDIDATE.source_commit + "\t" + BRANCH),
    ]:
        m.require(prep.line(REPO, *args) == want, "Git context drift: " + args[0])
    return main


def inputs():
    head = refs()
    source = CANDIDATE.source_commit
    m.require(prep.line(REPO, "show", "-s", "--format=%P", source) == BASE and
              prep.line(REPO, "diff", "--name-only", BASE, source) == m.RUNTIME, "delta scope")
    prep.git(REPO, "merge-base", "--is-ancestor", BASE, head)
    m.require(prep.line(REPO, "rev-parse", BASE + ":" + m.RUNTIME) == BASE_BLOB and
              m.sha(prep.git(REPO, "cat-file", "blob", BASE_BLOB)) == BASE_SHA, "339 ancestry")
    m.require(prep.line(REPO, "rev-parse", head + ":" + m.RUNTIME) == BASE_BLOB,
              "reassess after main runtime change")
    runtime = snapshot(CANDIDATE)
    # Require the production preparer to reject the isolated source on main.
    try:
        prep.candidate(REPO, source, head, CANDIDATE.git_blob_oid, CANDIDATE.sha256,
                       CANDIDATE.size_bytes, CANDIDATE.build, CANDIDATE.block_id)
    except prep.Stop as exc:
        m.require(str(exc) == "git verification failed: merge-base", "unrelated preparation error")
    else:
        raise m.Stop("candidate unexpectedly eligible on main")
    assets = {}
    for route, digest in PINS.items():
        data = prep.git(REPO, "show", source + ":" + route[1:])
        m.require(m.sha(data) == digest and prep.git(REPO, "show", head + ":" + route[1:]) == data,
                  "asset mismatch")
        assets[route] = data
    m.require(len(assets) == 5 and set(assets) == set(static.ASSETS), "wrong inventory")
    return head, runtime, assets


def read341(public):
    return Snapshot(public, os.geteuid(), runtime_sha=CANDIDATE.sha256,
                    runtime_size=CANDIDATE.size_bytes)


class TestOnlyServer(LabServer):
    """Ephemeral loopback only. Refuse credential-bearing requests before serving.
    Rejection cannot stop the browser from transmitting a shared cookie.
    """
    def __init__(self, files, context):
        super().__init__(files, context)

        class NoCredentials(self.RequestHandlerClass):
            def respond(self, head):
                if any(k in self.headers for k in ("Cookie", "Authorization", "Proxy-Authorization")):
                    self.send_error(403)
                    return
                super().respond(head)

        self.RequestHandlerClass = NoCredentials


def probe(server, client, route="/gis", headers=None, method="GET"):
    conn = http.client.HTTPSConnection("127.0.0.1", server.server_port, timeout=12, context=client)
    try:
        conn.connect()
        m.require(conn.sock.version() in ("TLSv1.2", "TLSv1.3"), "TLS")
        conn.request(method, route, headers=headers or {})
        resp = conn.getresponse()
        data = resp.read()
        m.require(resp.headers.get("Set-Cookie") is None and
                  resp.headers.get("Access-Control-Allow-Origin") is None and
                  resp.headers.get("Cache-Control") == "no-store", "response properties")
        return resp.status, data, resp.headers
    finally:
        conn.close()


def qualify(public):
    files = read341(public)
    try:
        test_snapshot(public, os.geteuid())
    except m.Stop as exc:
        m.require(str(exc) == "snapshot digest", "unrelated 340 rejection")
    else:
        raise m.Stop("old TEST reader accepted 341")
    with tempfile.TemporaryDirectory() as tmp:
        client, tls = contexts(Path(tmp))
    m.require(client.check_hostname and client.verify_mode == ssl.CERT_REQUIRED, "no TLS bypass")
    with running(TestOnlyServer(files, tls)) as server:
        for path, pin in {"/gis": CANDIDATE.sha256, **PINS}.items():
            status, data, hdr = probe(server, client, path + "?v=341")
            m.require(status == 200 and m.sha(data) == pin and
                      "connect-src 'none'" in hdr["Content-Security-Policy"], "GET identity")
            status, body, hdr = probe(server, client, path, method="HEAD")
            m.require((status, body, hdr["Content-Length"]) == (200, b"", str(len(data))), "HEAD")
        for header in ("Cookie", "Authorization", "Proxy-Authorization"):
            for route in ("/gis", "/assets/coverage-tiles.svg"):
                m.require(probe(server, client, route, {header: "fixture=1"})[0] == 403, "credentials")
        for path in ("/", "/.git/config", "/docs/FRONTIER.md", "/TEST-ONLY.json", static.RUNTIME_PATH):
            m.require(probe(server, client, path)[0] == 404, "exposure")
        m.require(probe(server, client, headers={"Host": "other.invalid"})[0] == 421, "host")
        m.require(probe(server, client, method="POST")[0] == 405, "write method")
        try:
            probe(server, ssl.SSLContext(ssl.PROTOCOL_TLS_CLIENT))
        except ssl.SSLCertVerificationError:
            pass
        else:
            raise m.Stop("unexpected TLS trust")


def main():
    m.require(os.geteuid() > 0 and len(sys.argv) == 1, "unprivileged lab only")
    head, runtime, assets = inputs()
    root = Path(tempfile.mkdtemp(prefix="TMAR-GIS-V2-341-lab-", dir=REPO.parent))
    try:
        m.require(stat.S_IMODE(root.stat().st_mode) == 0o700, "private lab directory")
        public = root / "test-341"
        populate(public, runtime, assets)
        verify(public, runtime, assets)
        qualify(public)
        m.require(refs() == head, "ref changed")
        report = {"scope": "LOOPBACK_TLS_OFFLINE_ONLY", "release_authorized": False,
                  "install_authorized": False, "input_main": head, "branch": BRANCH,
                  "identity": asdict(CANDIDATE), "assets": dict(PINS),
                  "directory_mode": "0700", "https_get": 6, "https_head": 6,
                  "credential_refusals": 6, "private_routes_denied": 5,
                  "wrong_host_rejected": True, "post_rejected": True, "untrusted_tls_rejected": True,
                  "production_preparer_rejected": True, "historical_test_reader_rejected": True}
        text = json.dumps(report, indent=2, sort_keys=True) + "\n"
        write_new(root / "TEST-ONLY.json", text.encode(), 0o600)
        print(text, end="")
        print(root, file=sys.stderr)
    except BaseException:
        shutil.rmtree(root)
        raise


if __name__ == "__main__":
    main()
