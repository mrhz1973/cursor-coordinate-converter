"""Direct backend only. No real ports, data, installers, or service changes.
Run with python3 -E -s -S -B v2/slow_response343.py from the artifact directory.
"""
import contextlib
from concurrent.futures import ThreadPoolExecutor
import hashlib
import http.client
import json
import os
from pathlib import Path
import socket
import subprocess
import sys
import threading
import time
import types
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
import static_runtime as current
import static_service as service

REPO = Path(os.environ.get("TMAR_FIXTURE_SOURCE", ROOT.parents[2]))
BASE = "ad1dc261133e14af970ce57710a69efd4c178dcc"
OLD = "c0d409e8e30663acb892e24a09b8a2ac975da922b70eb28be8cb6f9b9126679d"
HOST = "127.0.0.1"
RATE = 512 * 1024
PATH = "/coordinate_converter%20Claude.html"
DOC = "coordinate_converter Claude.html"
PINS = {
    337: ("02b5a7b80305057300b66047eaa940a59127281e",
          "40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960"),
    343: ("42002ad5b2779d4d4b58e612a2033bd4336141d8",
          "320215580a64b9d91b768331a9243ee83b2e7785c9bbcce5b403e8c36f2867a2"),
}


def sha(data):
    return hashlib.sha256(data).hexdigest()


def pinned(rev, name, digest):
    data = subprocess.check_output(
        ["git", "--no-lazy-fetch", "-C", str(REPO), "show", rev + ":" + name], timeout=45)
    assert sha(data) == digest
    return data


class OneDocument:
    def __init__(self, build):
        self.data = pinned(PINS[build][0], DOC, PINS[build][1])

    def read(self, path):
        if path != PATH:
            raise FileNotFoundError
        return self.data, "text/html", "Sat, 12 Dec 2026 12:00:00 GMT"


class LocalTestServer(service.BoundedStaticServer):
    def get_request(self):
        client, address = super().get_request()
        client.setsockopt(socket.SOL_SOCKET, socket.SO_SNDBUF, 32768)
        return client, address


@contextlib.contextmanager
def running(server):
    with server:
        worker = threading.Thread(target=server.serve_forever, args=(.02,), daemon=True)
        worker.start()
        try:
            yield
        finally:
            server.shutdown()
            worker.join(3)
            assert not worker.is_alive()


def measure(server, expected, rate):
    with running(server), socket.socket() as sock:
        sock.settimeout(5)
        sock.setsockopt(socket.SOL_SOCKET, socket.SO_RCVBUF, 32768)
        sock.connect((HOST, server.server_port))
        sock.sendall(("GET " + PATH + " HTTP/1.0\r\n\r\n").encode("ascii"))
        with http.client.HTTPResponse(sock) as response:
            response.begin()
            assert response.status == 200 and int(response.getheader("Content-Length")) == len(expected)
            assert response.getheader("Transfer-Encoding") is None
            start = time.monotonic()
            body = bytearray()
            while len(body) < len(expected):
                part = response.read(16384)
                if not part:
                    break
                body.extend(part)
                if rate:
                    time.sleep(max(0, start + len(body) / rate - time.monotonic()))
            elapsed = round(time.monotonic() - start, 3)
        assert body and expected.startswith(body)
        assert server.slots.acquire(timeout=2)
        server.slots.release()
        return {"received": len(body), "seconds": elapsed, "declared": len(expected),
                "status": response.status, "complete": body == expected, "sha256": sha(body)}


def main():
    assert __debug__ and os.geteuid() != 0 and service.NETWORK_SECONDS == 45
    assert service.CONNECTIONS == 4 and service.BACKLOG == 8 and current.RUNTIME_PATH == PATH
    code = pinned(BASE, "docs/hosting/gis-runtime-artifact/static_runtime.py", OLD)
    previous = types.ModuleType("old_static_runtime")
    exec(compile(code, "old_static_runtime", "exec"), previous.__dict__)
    assert previous.ASSETS == current.ASSETS and previous.RUNTIME_PATH == PATH
    docs = {build: OneDocument(build) for build in PINS}
    checks = {}
    # Construct the old handler before starting any worker. Only its handler
    # differs from the new one. The listener, timers, fixtures and rate match.
    with patch.object(service, "static", previous):
        control = LocalTestServer((HOST, 0), docs[337], connections=1)
    cases = [("control337", control, 337, RATE)]
    for name, build, rate, seconds in (("new337", 337, RATE, 45), ("new343", 343, RATE, 45),
                                        ("fast343", 343, None, 45), ("cutoff343", 343, RATE, 2)):
        server = LocalTestServer((HOST, 0), docs[build], connections=1, network_seconds=seconds)
        cases.append((name, server, build, rate))
    with ThreadPoolExecutor(max_workers=len(cases)) as pool:
        jobs = {name: pool.submit(measure, srv, docs[build].data, rate)
                for name, srv, build, rate in cases}
        for name, job in jobs.items():
            checks[name] = job.result(timeout=55)
    assert not checks["control337"]["complete"] and 14 <= checks["control337"]["seconds"] < 20
    assert not checks["cutoff343"]["complete"] and checks["cutoff343"]["seconds"] < 6
    for name, build in (("new337", 337), ("new343", 343), ("fast343", 343)):
        assert checks[name]["complete"] and checks[name]["sha256"] == PINS[build][1]
        if name.startswith("new"):
            assert 15 < checks[name]["seconds"] < 45
    print(json.dumps({"scope": "local direct HTTP only, synthetic throttling",
                      "bytes_per_second": RATE, "absolute_seconds": service.NETWORK_SECONDS,
                      "before": OLD, "after": sha((ROOT / "static_runtime.py").read_bytes()),
                      "checks": checks, "status": "PASS_SCOPED"}))


if __name__ == "__main__":
    if not __debug__:
        raise SystemExit("checks require standard mode")
    main()
