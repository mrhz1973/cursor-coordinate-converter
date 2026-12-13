"""Candidate read-only, allowlisted GIS static HTTP backend.

No CLI, production binding, service installation or TLS administration.
The future trusted service supplies a preopened trusted directory path and
publisher UID. Tests bind only an ephemeral loopback listener. HTTPS /gis
continues to be handled by the existing separate gateway.
"""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import os
import stat
import threading
from urllib.parse import urlsplit
from email.utils import formatdate

import publication_model as m

RUNTIME_PATH = "/coordinate_converter%20Claude.html"
ASSETS = {
    "/assets/coverage-tiles.svg": ("coverage-tiles.svg", "image/svg+xml"),
    "/assets/measure-distance.svg": ("measure-distance.svg", "image/svg+xml"),
    "/assets/measure-polygon.png": ("measure-polygon.png", "image/png"),
    "/assets/waypoint-map.png": ("waypoint-map.png", "image/png"),
    # Preserve the exact public legal route from the LIVE phase1 snapshot.
    # Its fixed basename in assets is not a second public URL.
    "/data/carto/igm/NOTICE.md": ("igm-notice.md", "text/plain; charset=utf-8"),
}


class StaticFiles:
    def __init__(self, trusted_public, publisher_uid):
        m.require(os.geteuid() != 0, "static backend must be nonprivileged")
        m.require(type(publisher_uid) is int and publisher_uid > 0, "publisher UID")
        self.uid = publisher_uid
        flags = os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW
        self.public = os.open(trusted_public, flags)
        self.assets = None
        try:
            self._check_dir(self.public)
            self.assets = os.open("assets", flags, dir_fd=self.public)
            self._check_dir(self.assets)
        except BaseException:
            self.close()
            raise

    def close(self):
        if self.assets is not None:
            os.close(self.assets)
            self.assets = None
        if self.public is not None:
            os.close(self.public)
            self.public = None

    def _check_dir(self, fd):
        s = os.fstat(fd)
        m.require(stat.S_ISDIR(s.st_mode) and s.st_uid == self.uid and
                  not stat.S_IMODE(s.st_mode) & 0o022, "unsafe public directory")

    def _check_file(self, s):
        m.require(stat.S_ISREG(s.st_mode) and s.st_uid == self.uid and
                  stat.S_IMODE(s.st_mode) == 0o644 and s.st_nlink == 1 and
                  0 < s.st_size <= m.MAX_BYTES, "unsafe public entry")

    def read(self, path):
        if path == RUNTIME_PATH:
            directory, name, mime = self.public, m.RUNTIME, "text/html"
        elif path in ASSETS:
            name, mime = ASSETS[path]
            directory = self.assets
        else:
            raise FileNotFoundError("path not allowlisted")
        self._check_dir(directory)
        f = os.open(name, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK, dir_fd=directory)
        try:
            a = os.fstat(f)
            self._check_file(a)
            content = bytearray()
            while len(content) < a.st_size:
                chunk = os.read(f, min(1024*1024, a.st_size-len(content)))
                m.require(chunk, "short static entry")
                content.extend(chunk)
            m.require(os.read(f, 1) == b"", "static entry grew")
            b = os.fstat(f)
            self._check_file(b)
            m.require((a.st_dev,a.st_ino,a.st_size,a.st_mtime_ns,a.st_ctime_ns) ==
                      (b.st_dev,b.st_ino,b.st_size,b.st_mtime_ns,b.st_ctime_ns),
                      "static entry changed while reading")
            return bytes(content), mime, formatdate(a.st_mtime, usegmt=True)
        finally:
            os.close(f)


def handler_for(files, max_inflight=4):
    m.require(type(max_inflight) is int and 1 <= max_inflight <= 8, "request bound")
    slots = threading.BoundedSemaphore(max_inflight)

    class Handler(BaseHTTPRequestHandler):
        server_version = "TMAR-GIS-static/1"
        sys_version = ""
        protocol_version = "HTTP/1.0"

        def setup(self):
            super().setup()
            self.connection.settimeout(15)

        def log_message(self, *args):
            # No query strings or request-derived content in the access log.
            pass

        def do_GET(self):
            self.respond(False)

        def do_HEAD(self):
            self.respond(True)

        def do_POST(self):
            self.send_error(405)

        def respond(self, head):
            # BaseHTTPRequestHandler may normalize a leading double slash.
            # Check the original request-target as well as its parsed path.
            parts = self.requestline.split()
            raw = parts[1] if len(parts) >= 2 else ""
            if (raw != self.path or not raw.startswith("/") or raw.startswith("//") or
                    any(ord(c) < 33 or ord(c) > 126 for c in raw)):
                self.send_error(404)
                return
            try:
                url = urlsplit(self.path)
            except ValueError:
                self.send_error(400)
                return
            if url.scheme or url.netloc or url.fragment or (
                    url.path != RUNTIME_PATH and url.path not in ASSETS):
                self.send_error(404)
                return
            if not slots.acquire(blocking=False):
                self.send_error(503)
                return
            try:
                try:
                    data, mime, modified = files.read(url.path)
                except FileNotFoundError:
                    self.send_error(404)
                    return
                except (OSError,m.Stop):
                    self.send_error(503)
                    return
                self.send_response(200)
                self.send_header("Content-Type",mime)
                self.send_header("Content-Length",str(len(data)))
                self.send_header("Last-Modified",modified)
                self.send_header("X-Content-Type-Options","nosniff")
                self.end_headers()
                if not head:
                    # SocketWriter uses sendall: its timeout covers a whole write.
                    # Keep the per-write limit and the server's absolute deadline.
                    with memoryview(data) as body:
                        for offset in range(0, len(body), 32768):
                            self.wfile.write(body[offset:offset + 32768])
            finally:
                slots.release()

    return Handler


class FixtureServer(ThreadingHTTPServer):
    """Only used for local testing; production bind/service is unqualified."""
    daemon_threads = True
    def __init__(self, files):
        super().__init__(("127.0.0.1",0),handler_for(files))
