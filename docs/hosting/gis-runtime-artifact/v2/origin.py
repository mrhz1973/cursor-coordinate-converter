"""GIS V2 TEST reader and laboratory transport. No install or live listener.

The public snapshot has no access to client-selected filesystem paths.
The lab only binds ephemeral loopback ports, with no production mode.
"""
import os
from pathlib import Path
import ssl
import sys
from types import MappingProxyType

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import publication_model as model
import static_runtime as static
from static_service import BoundedStaticServer

# The only TEST runtime authorized for local qualification, not for release.
TEST_SHA = "18fd5da01b97cba0366c5a7c6697b9004c64563e3e3f55ea79a1430da36240c5"
TEST_BYTES = 11564297
PINS = MappingProxyType({
    "/assets/coverage-tiles.svg": "881f1a0a5b5190428b68dced4869af5af6c2933f300afa3481632a287c2e935e",
    "/assets/measure-distance.svg": "c16fe0ec3dfa190f276bb91e1b35743eda963d569f1ffd887e1cd17c471edd47",
    "/assets/measure-polygon.png": "0023737969b9bd853684f90ef0398ae60cd1cc42ef0af0cd2c25d4ec02cc8675",
    "/assets/waypoint-map.png": "cb894d71d47392fdfde43177d45994e648fae4555ca3b7b09749bab074021b8d",
    "/data/carto/igm/NOTICE.md": "5c9842ebd7d64fd88d19a7d54b2d780ffb3f86da53a474a224361b40ec9994f7",
})
# Offline qualification only. Keep remote connections, sensors and forms off.
CSP = ("default-src 'none'; script-src 'unsafe-inline' blob:; style-src 'unsafe-inline'; "
       "img-src 'self' data: blob:; font-src data:; worker-src blob:; "
       "connect-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")


class Snapshot:
    """Load through the existing no-follow reader. Never serve mutable disk data."""
    def __init__(self, public, owner, *, runtime_sha=TEST_SHA, runtime_size=TEST_BYTES):
        files = static.StaticFiles(public, owner)
        try:
            model.require(PINS.keys() == static.ASSETS.keys(), "allowlist drift")
            leaves = {name for name, _ in static.ASSETS.values()}
            model.require(len(leaves) == len(PINS), "asset alias")
            def inventory():
                model.require(set(os.listdir(files.public)) == {model.RUNTIME, "assets"}
                              and set(os.listdir(files.assets)) == leaves, "inventory mismatch")
            inventory()
            result = {}
            for route, digest in {**PINS, static.RUNTIME_PATH: runtime_sha}.items():
                entry = files.read(route)
                model.require(model.sha(entry[0]) == digest, "snapshot digest")
                if route == static.RUNTIME_PATH:
                    model.require(len(entry[0]) == runtime_size, "runtime size")
                result[route] = entry
            inventory()
            self.entries = MappingProxyType(result)
        finally:
            files.close()

    def read(self, route):
        try:
            return self.entries[route]
        except KeyError:
            raise FileNotFoundError("outside GIS") from None


def test_snapshot(public, owner):
    return Snapshot(public, owner)


def tls_context(chain, key):
    ctx = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
    ctx.minimum_version = ssl.TLSVersion.TLSv1_2
    ctx.set_alpn_protocols(["http/1.1"])
    ctx.load_cert_chain(chain, key)
    return ctx


def origin_handler(files, authority):
    class Handler(static.handler_for(files)):
        def end_headers(self):
            self.send_header("Cache-Control", "no-store")
            self.send_header("Content-Security-Policy", CSP)
            self.send_header("Cross-Origin-Resource-Policy", "same-origin")
            self.send_header("Referrer-Policy", "no-referrer")
            self.send_header("Permissions-Policy",
                             "geolocation=(), accelerometer=(), gyroscope=(), magnetometer=()")
            super().end_headers()

        def respond(self, head):
            # Validate original request target before mapping the sole HTML
            # alias. Keep the compatibility route internal to the reader.
            if self.headers.get_all("Host", []) != [authority]:
                self.send_error(421)
                return
            parts = self.requestline.split()
            if (len(parts) != 3 or parts[1] != self.path or "#" in self.path or
                    any(not 33 <= ord(c) <= 126 for c in self.path)):
                self.send_error(404)
                return
            path, sep, query = self.path.partition("?")
            if path == "/gis":
                self.path = static.RUNTIME_PATH + sep + query
                self.requestline = " ".join((parts[0], self.path, parts[2]))
            elif path not in PINS:
                self.send_error(404)
                return
            super().respond(head)
    return Handler


class LabServer(BoundedStaticServer):
    """Test adapter. No external bind, no redirection and no production key."""
    def __init__(self, files, context=None):
        self.context = context
        super().__init__(("127.0.0.1", 0), files)
        self.authority = f"127.0.0.1:{self.server_port}"
        self.RequestHandlerClass = origin_handler(files, self.authority)

    def get_request(self):
        sock, addr = super().get_request()
        if self.context is not None:
            # The bounded worker, not accept(), owns the handshake.
            try:
                sock = self.context.wrap_socket(sock, server_side=True, do_handshake_on_connect=False)
            except BaseException:
                sock.close()
                raise
        return sock, addr
