"""Loopback QA. Only pinned Git objects and private temporary files are used."""
from __future__ import annotations

import contextlib
from concurrent.futures import ThreadPoolExecutor
import http.client as http
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import platform
import shutil
import socket
import ssl
import subprocess
import sys
import tempfile
import threading
import time
import types
from urllib.parse import urlsplit
import zlib

import prepare as p

HOST = "127.0.0.1"
SITE = "gis.test"
PATH = "/coordinate_converter%20Claude.html"
RATE = 1280 * 1024
CHUNK = 32768


def module(name, source):
    obj = types.ModuleType(name)
    sys.modules[name] = obj
    exec(compile(source, name, "exec"), obj.__dict__)
    return obj


def static_backend(files):
    prefix = "docs/hosting/gis-runtime-artifact/"
    module("publication_model", p.pinned(p.BASE, prefix + "publication_model.py",
           "8b39ca01cbc0a485f6dbfb82bb61d7f55694e2fc92ec9af1acaa82cc77a05d3d"))
    static = module("gis_static", p.pinned(p.BASE, prefix + "static_runtime.py",
                    "c0d409e8e30663acb892e24a09b8a2ac975da922b70eb28be8cb6f9b9126679d"))
    assert static.RUNTIME_PATH == PATH
    return static.FixtureServer(files)


class Documents:
    def __init__(self):
        self.docs = {n: p.pinned(ref, "coordinate_converter Claude.html", digest)
                     for n, (ref, digest) in p.RUNTIME.items()}
        self.build = 337

    def read(self, path):
        if path != PATH:
            raise FileNotFoundError
        return self.docs[self.build], "text/html", "Sat, 12 Dec 2026 12:00:00 GMT"


@contextlib.contextmanager
def running(server):
    with server:
        thread = threading.Thread(target=server.serve_forever, args=(0.025,), daemon=True)
        thread.start()
        try:
            yield server.server_port
        finally:
            server.shutdown()
            thread.join(3)
            assert not thread.is_alive()


def targets(port):
    # Never let the real default destinations see a test.
    return {"gis": ("http", HOST, port), "gh": ("http", HOST, port),
            "ors": ("https", HOST, port)}


def child():
    filename, expected, port = sys.argv[2:]
    if expected not in (p.LIVE, p.CANDIDATE):
        raise ValueError("unknown proxy")
    content = p.verified(Path(filename).read_bytes(), expected)
    proxy = module("isolated_proxy", content)
    service = proxy.create_server("https://" + SITE, targets=targets(int(port)))
    # Bound the local kernel queue so a fast loopback cannot hide a slow reader.
    service.socket.setsockopt(socket.SOL_SOCKET, socket.SO_SNDBUF, 65536)
    with running(service) as address:
        print(json.dumps([address, p.sha(content)]), flush=True)
        for cmd in sys.stdin:
            if cmd.strip() == "active":
                print(service.active_connections, flush=True)
            else:
                break


@contextlib.contextmanager
def gateway(path, digest, backend):
    cmd = [sys.executable, "-ESB", str(Path(__file__).resolve()),
           "--child", str(path), digest, str(backend)]
    with subprocess.Popen(cmd, stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                          text=True, encoding="utf-8") as worker:
        try:
            port, observed = json.loads(worker.stdout.readline())
            assert observed == digest

            def active():
                worker.stdin.write("active\n")
                worker.stdin.flush()
                return int(worker.stdout.readline())

            yield port, active
            await_idle(active)
        finally:
            worker.stdin.close()
            try:
                worker.wait(timeout=5)
            except subprocess.TimeoutExpired:
                worker.kill()
                worker.wait()
                raise
        assert worker.returncode == 0


def await_idle(active, seconds=2):
    end = time.monotonic() + seconds
    while active() and time.monotonic() < end:
        time.sleep(.05)
    assert active() == 0


def request(port, path=PATH, method="GET", *, close=True):
    conn = http.HTTPConnection(HOST, port, timeout=12)
    conn.connect()
    conn.sock.setsockopt(socket.SOL_SOCKET, socket.SO_RCVBUF, 65536)
    conn.request(method, path, headers={"Host": SITE, "Connection": "close" if close else "keep-alive"})
    return conn, conn.getresponse()


def tls(root):
    exe = shutil.which("openssl")
    if not exe and sys.platform == "win32":
        exe = str(Path(os.environ["ProgramFiles"]) / "Git/usr/bin/openssl.exe")
    if not exe or not Path(exe).is_file():
        raise ValueError("local openssl required")
    cert, key = root / "loopback.pem", root / "loopback.key"
    subprocess.run([exe, "req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "1",
                    "-subj", "/CN=gis-loopback.invalid", "-addext", "subjectAltName=IP:127.0.0.1",
                    "-keyout", str(key), "-out", str(cert)], check=True, capture_output=True)
    server, client = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER), ssl.SSLContext(ssl.PROTOCOL_TLS_CLIENT)
    server.load_cert_chain(cert, key)
    client.load_verify_locations(cafile=str(cert))
    assert client.check_hostname and client.verify_mode == ssl.CERT_REQUIRED
    return server, client


class Bridge(BaseHTTPRequestHandler):
    """Fixture for the unbuffered /gis rewrite, HTTP/1.1 gzip and TLS, not Nginx."""
    protocol_version = "HTTP/1.1"

    def log_message(self, *args):
        pass

    def do_GET(self):
        if urlsplit(self.path).path != "/gis":
            self.send_error(404)
            return
        conn, source = request(self.server.port, PATH + self.path[4:])
        with contextlib.closing(conn), source:
            assert source.status == 200
            self.send_response(source.status)
            for name in ("Content-Type", "Cache-Control", "X-Content-Type-Options"):
                self.send_header(name, source.getheader(name))
            self.send_header("Content-Encoding", "gzip")
            self.send_header("Transfer-Encoding", "chunked")
            self.send_header("Connection", "close")
            self.end_headers()
            self.close_connection = True
            encoder = zlib.compressobj(1, wbits=31)
            total = 0
            start = time.monotonic()
            length = int(source.getheader("Content-Length"))
            while total < length:
                part = source.read1(CHUNK)
                if not part:
                    # Simulate the intermediary closing an incomplete chunked response.
                    break
                total += len(part)
                self.emit(encoder.compress(part))
                if self.server.rate:
                    time.sleep(max(0, start + total / self.server.rate - time.monotonic()))
            if total == length:
                self.emit(encoder.flush())
                self.wfile.write(b"0\r\n\r\n")
            else:
                self.emit(encoder.flush(zlib.Z_SYNC_FLUSH))

    def emit(self, packet):
        if packet:
            self.wfile.write(b"%x\r\n" % len(packet) + packet + b"\r\n")


def download(tls_pair, port, data, *, slow=False, query="", expected=True):
    srv, cli = tls_pair
    bridge = ThreadingHTTPServer((HOST, 0), Bridge)
    bridge.socket = srv.wrap_socket(bridge.socket, server_side=True)
    bridge.port = port
    bridge.rate = RATE if slow else 0
    start = time.monotonic()
    with running(bridge) as addr:
        conn = http.HTTPSConnection(HOST, addr, timeout=18, context=cli)
        with contextlib.closing(conn):
            conn.connect()
            version = conn.sock.version()
            conn.request("GET", "/gis" + query)
            with conn.getresponse() as res:
                assert res.status == 200 and res.chunked and res.getheader("Content-Encoding") == "gzip"
                assert res.getheader("Content-Type") == "text/html"
                assert res.getheader("Cache-Control") == "no-store"
                assert res.getheader("X-Content-Type-Options") == "nosniff"
                try:
                    raw = res.read()
                    complete = True
                except http.IncompleteRead as error:
                    raw = error.partial
                    complete = False
    decoder = zlib.decompressobj(31)
    received = decoder.decompress(raw) + decoder.flush()
    elapsed = time.monotonic() - start
    exact = received == data
    if expected:
        assert exact and complete and decoder.eof, (len(received), elapsed)
        if slow:
            assert elapsed > 5
    else:
        assert not exact and not complete and not decoder.eof and 0 < len(received) < len(data), (
            len(received), elapsed, complete, decoder.eof)
    return dict(verified_tls=version, http=200, slow=slow, seconds=round(elapsed, 3),
                decoded=len(received), sha256=p.sha(received), gzip_finished=decoder.eof,
                complete=complete, exact=exact, appended_504=b"HTTP/1.1 504 " in received[-1024:])


def interrupted(port, active, data):
    conn, r = request(port, close=False)
    with contextlib.closing(conn), r:
        assert r.status == 200
        start = time.monotonic()
        await_idle(active, 8)
        elapsed = time.monotonic() - start
        assert 3.8 <= elapsed < 8
        try:
            r.read()
            raise AssertionError("stalled transfer unexpectedly complete")
        except http.IncompleteRead as err:
            prefix = err.partial
        assert 0 < len(prefix) < len(data) and data.startswith(prefix)
    conn, r = request(port)
    with contextlib.closing(conn), r:
        assert r.status == 200 and r.read(100)
    await_idle(active, 3)
    return dict(stall_seconds=round(elapsed, 3), prefix=len(prefix),
                no_appended_error=True, disconnect_released=True)


def swap(path, current, replacement, wanted):
    # Private QA directory only. Both directions refuse drift before replacement.
    p.verified(path.read_bytes(), current)
    p.verified(replacement, wanted)
    temp = path.with_suffix(".next")
    with temp.open("xb") as output:
        output.write(replacement)
        output.flush()
        os.fsync(output.fileno())
    p.verified(temp.read_bytes(), wanted)
    os.replace(temp, path)
    p.verified(path.read_bytes(), wanted)


class FailedHealthCheck(Exception):
    pass


def rehearse(root):
    original, revised, delta = p.materials()
    files = Documents()
    result = dict(platform=sys.platform, python=platform.python_version(), scope="local TLS bridge",
                  hashes=p.manifest(), slow_bytes_per_second=RATE, transitions=[])
    path, backup = root / p.NAME, root / "backup.bin"
    path.write_bytes(original)
    backup.write_bytes(p.verified(path.read_bytes(), p.LIVE))
    for wrong, want in [(original[:-1], p.LIVE), (revised[:-1], p.CANDIDATE)]:
        try:
            swap(path, p.LIVE, wrong, want)
        except ValueError:
            assert path.read_bytes() == original
        else:
            raise AssertionError("corrupt image accepted")
    result["corrupt_images_refused"] = 2
    channel = tls(root)
    with running(static_backend(files)) as backend:
        with gateway(path, p.LIVE, backend) as (port, _):
            result["before"] = download(channel, port, files.docs[337], slow=True, expected=False)
            result["transitions"].append(p.sha(path.read_bytes()))
        swap(path, p.LIVE, revised, p.CANDIDATE)
        try:
            with gateway(path, p.CANDIDATE, backend) as (port, active):
                result["transitions"].append(p.sha(path.read_bytes()))
                with ThreadPoolExecutor(max_workers=2) as pool:
                    slow = pool.submit(download, channel, port, files.docs[337], slow=True)
                    deadline = time.monotonic() + 4
                    while not active() and time.monotonic() < deadline:
                        time.sleep(.025)
                    assert active() > 0
                    result["concurrent"] = download(channel, port, files.docs[337], query="?v=337")
                    result["overlap"] = not slow.done()
                    assert result["overlap"]
                    result["fixed337"] = slow.result(timeout=19)
                result["interruption"] = interrupted(port, active, files.docs[337])
                result["recovery"] = download(channel, port, files.docs[337])
                files.build = 342
                result["fixed342"] = download(channel, port, files.docs[342], slow=True, query="?v=342")
                files.build = 337
            # Explicit failed promotion check. Exercise automatic return from backup.
            raise FailedHealthCheck
        except FailedHealthCheck:
            result["induced_failure"] = True
        finally:
            files.build = 337
            swap(path, p.CANDIDATE, backup.read_bytes(), p.LIVE)
        with gateway(path, p.LIVE, backend) as (port, _):
            result["transitions"].append(p.sha(path.read_bytes()))
            assert path.read_bytes() == backup.read_bytes() == p.transform(revised, delta, reverse=True)
            result["restored"] = download(channel, port, files.docs[337])
            result["restored_slow"] = download(channel, port, files.docs[337], slow=True, expected=False)
    assert result["transitions"] == [p.LIVE, p.CANDIDATE, p.LIVE]
    result["status"] = "PASS_SCOPED"
    return result


if __name__ == "__main__":
    if not __debug__:
        raise RuntimeError("assertions required")
    if len(sys.argv) == 5 and sys.argv[1] == "--child":
        child()
    elif len(sys.argv) == 1:
        with tempfile.TemporaryDirectory(prefix="gis-qa-") as location:
            report = rehearse(Path(location))
        assert not Path(location).exists()
        report["temporary_files_removed"] = True
        print(json.dumps(report))
    else:
        raise SystemExit("No remote targets or install arguments allowed.")
