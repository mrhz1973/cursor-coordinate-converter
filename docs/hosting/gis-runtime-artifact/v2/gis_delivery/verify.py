"""Additional tests for the pinned delivery patch. No production listener or data."""
from __future__ import annotations

import contextlib
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import sys
import tempfile
import types
from unittest.mock import patch

import prepare as p
import rehearse as lab


class Reply(BaseHTTPRequestHandler):
    """Static backend variations, loopback only."""
    def log_message(self, *args):
        pass

    def do_GET(self):
        status, mime, length = self.server.case
        body = b"mock"
        self.send_response(status)
        self.send_header("Content-Type", mime)
        if length == "chunked":
            self.send_header("Transfer-Encoding", "chunked")
            body = b"4\r\nmock\r\n0\r\n\r\n"
        elif length is not None:
            self.send_header("Content-Length", str(length))
            if length == 0:
                body = b""
        self.send_header("Set-Cookie", "fixture=private")
        self.send_header("Connection", "close")
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)

    do_HEAD = do_GET


def check_routes(proxy):
    origin = ThreadingHTTPServer((lab.HOST, 0), Reply)
    result = []
    with lab.running(origin) as upstream:
        server = proxy.create_server("https://" + lab.SITE, targets=lab.targets(upstream))
        with lab.running(server) as port, patch.object(
                proxy, "_send_gis_html", wraps=proxy._send_gis_html) as spy:
            html = "text/html"
            for label, route, method, code, content, size, expected, uses_writer in (
                ("exact", lab.PATH, "GET", 200, html, 4, 200, True),
                ("query", lab.PATH + "?v=342", "GET", 200, "TEXT/HTML; charset=UTF-8", 4, 200, True),
                ("head", lab.PATH, "HEAD", 200, html, 4, 200, False),
                ("other_path", "/gis", "GET", 200, html, 4, 200, False),
                ("asset", "/assets/coverage-tiles.svg", "GET", 200, "image/svg+xml", 4, 200, False),
                ("suffix", lab.PATH + ".bak", "GET", 200, html, 4, 200, False),
                ("json", lab.PATH, "GET", 200, "application/json", 4, 200, False),
                ("partial_status", lab.PATH, "GET", 206, html, 4, 206, False),
                ("error", lab.PATH, "GET", 404, html, 4, 404, False),
                ("post", lab.PATH, "POST", 200, html, 4, 405, False),
                ("routing", "/_routing/gh/info", "GET", 200, html, 4, 200, False),
                ("short", lab.PATH, "GET", 200, html, 19, 502, False),
                ("missing_length", lab.PATH, "GET", 200, html, None, 502, False),
                ("empty", lab.PATH, "GET", 200, html, 0, 502, False),
                ("chunked_upstream", lab.PATH, "GET", 200, html, "chunked", 502, False),
            ):
                origin.case = (code, content, size)
                spy.reset_mock()
                conn, reply = lab.request(port, route, method)
                with contextlib.closing(conn), reply:
                    data = reply.read()
                    assert reply.status == expected, (label, reply.status)
                    assert spy.call_count == int(uses_writer), label
                    assert reply.getheader("Cache-Control") == "no-store"
                    assert reply.getheader("X-Content-Type-Options") == "nosniff"
                    assert reply.getheader("Set-Cookie") is None
                    assert int(reply.getheader("Content-Length")) == len(data)
                    if expected == 502:
                        assert json.loads(data) == {"error": "gis_incomplete_document"}
                    elif method == "HEAD":
                        assert not data
                    elif expected == code:
                        assert data == b"mock"
                result.append(label)
            lab.await_idle(lambda: server.active_connections)
    return result


def check_limits(proxy):
    class Endpoint:
        def __init__(self, fault=None):
            self.timeout = 1.75
            self.fault = fault
            self.parts = []
            self.clock = 0.0
            self.budgets = []

        def gettimeout(self):
            return self.timeout

        def settimeout(self, n):
            self.timeout = n

        def send(self, block):
            assert 0 < len(block) <= 65536
            assert 0 < self.timeout <= 5
            self.budgets.append(self.timeout)
            if self.fault == "zero":
                return 0
            if self.fault == "closed":
                raise BrokenPipeError
            if self.fault == "timeout":
                raise TimeoutError
            if self.fault == "drip":
                self.clock += min(self.timeout, 3.75)
                return 1
            n = min(len(block), 6147)
            self.parts.append(bytes(block[:n]))
            return n

    message = bytes(range(256)) * 1000
    result = []
    for kind, failure in ((None, None), ("zero", ConnectionError), ("closed", BrokenPipeError),
                          ("timeout", TimeoutError), ("drip", TimeoutError)):
        endpoint = Endpoint(kind)
        clock = types.SimpleNamespace(monotonic=lambda: endpoint.clock)
        with patch.object(proxy, "time", clock):
            try:
                proxy._send_gis_html(endpoint, message, 5)
            except OSError as err:
                assert type(err) is failure
            else:
                assert failure is None and b"".join(endpoint.parts) == message
        if kind == "drip":
            assert endpoint.clock == 60 and endpoint.budgets[-1] < 5
        assert endpoint.timeout == 1.75
        result.append(kind or "partial_sends")
    return result


def check_integrity(before, after, delta):
    def reject(call):
        try:
            call()
        except ValueError:
            return
        raise AssertionError("accepted unexpected input")

    reject(lambda: p.transform(before[:-1], delta))
    reject(lambda: p.transform(before, delta + b" "))
    reject(lambda: p.transform(after[:-1], delta, reverse=True))
    with tempfile.TemporaryDirectory(prefix="gis-refuse-") as tmp:
        path = Path(tmp) / p.NAME
        path.write_bytes(before + b"\n")
        reject(lambda: lab.swap(path, p.LIVE, after, p.CANDIDATE))
        assert path.read_bytes() == before + b"\n"
        path.write_bytes(after)
        reject(lambda: lab.swap(path, p.CANDIDATE, before[:-1], p.LIVE))
        assert path.read_bytes() == after
    return ["baseline", "patch", "reverse", "active_drift", "backup"]


def compatibility(before, after):
    # Separate from the timed Mac baseline. Windows may queue the original
    # sendall in a single system call, so no fault reproduction is claimed.
    result = {"scope": "compatibility, no baseline fault assertion"}
    docs = lab.Documents()
    with tempfile.TemporaryDirectory(prefix="gis-compat-") as tmp:
        root = Path(tmp)
        pair = lab.tls(root)
        path = root / p.NAME
        path.write_bytes(before)
        backup = path.read_bytes()
        with lab.running(lab.static_backend(docs)) as backend:
            lab.swap(path, p.LIVE, after, p.CANDIDATE)
            try:
                with lab.gateway(path, p.CANDIDATE, backend) as (port, active):
                    for build in (337, 342):
                        docs.build = build
                        result[str(build)] = lab.download(pair, port, docs.docs[build], slow=True)
                    docs.build = 337
                    result["interruption"] = lab.interrupted(port, active, docs.docs[337])
            finally:
                lab.swap(path, p.CANDIDATE, backup, p.LIVE)
            with lab.gateway(path, p.LIVE, backend) as (port, _):
                result["rollback"] = lab.download(pair, port, docs.docs[337])
                result["restored_hash"] = p.sha(path.read_bytes())
    return result


def main():
    if not __debug__:
        raise RuntimeError("assertions required")
    before, after, delta = p.materials()
    base = lab.module("base_proxy", before)
    proxy = lab.module("delivery_proxy", after)
    assert base.PRODUCTION_TARGETS == proxy.PRODUCTION_TARGETS
    assert base.MAX_RESPONSE_BYTES == proxy.MAX_RESPONSE_BYTES
    assert base.MAX_REQUEST_BYTES == proxy.MAX_REQUEST_BYTES
    assert base.UPSTREAM_TIMEOUT_SECONDS == proxy.UPSTREAM_TIMEOUT_SECONDS
    result = dict(platform=sys.platform, candidate=p.sha(after), unchanged_targets=True,
                  routes=check_routes(proxy), limits=check_limits(proxy),
                  refusals=check_integrity(before, after, delta))
    if sys.argv[1:] == ["--compatibility"]:
        result["compatibility"] = compatibility(before, after)
    elif sys.argv[1:]:
        raise SystemExit("unexpected option")
    print(json.dumps(dict(result, status="PASS_SCOPED")))


if __name__ == "__main__":
    main()
