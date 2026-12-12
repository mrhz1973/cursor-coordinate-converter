"""Local HTTPS proof for an isolated 341 DNS name. Never resolves the name.

Run in v2 with GIS_V2_TEST341_PACK and GIS_V2_TEST_NAME set. No trust store,
DNS, production certificate, listener outside loopback or persistent key.
"""
from datetime import datetime, timezone
import http.client
import json
import os
from pathlib import Path
import re
import socket
import ssl
import subprocess
import tempfile

from origin import LabServer, PINS, origin_handler, tls_context
from test341_lab import CANDIDATE, read341, running
import publication_model as m


def temporary_tls(directory, name):
    key, cert = directory / "key.pem", directory / "leaf.pem"
    subprocess.run(["openssl", "req", "-newkey", "ec", "-pkeyopt", "ec_paramgen_curve:prime256v1",
                    "-x509", "-nodes", "-days", "1", "-subj", "/CN=GIS Test Laboratory",
                    "-addext", "subjectAltName=DNS:" + name, "-addext", "extendedKeyUsage=serverAuth",
                    "-addext", "basicConstraints=critical,CA:FALSE", "-keyout", str(key), "-out", str(cert)],
                   stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE,
                   check=True, timeout=12)
    client = ssl.SSLContext(ssl.PROTOCOL_TLS_CLIENT)
    client.hostname_checks_common_name = False
    client.load_verify_locations(cafile=str(cert))
    m.require(client.check_hostname and client.verify_mode == ssl.CERT_REQUIRED, "client trust")
    server = tls_context(cert, key)
    key.unlink()
    cert.unlink()
    return client, server


class NamedLab(LabServer):
    def __init__(self, bundle, tls, name):
        # Fixed lab policy. Never instantiate the production service.
        super().__init__(bundle, tls)
        self.authority = name + ":9443"

        class Request(origin_handler(bundle, self.authority)):
            def respond(self, head):
                if any(field in self.headers for field in
                       ("Cookie", "Authorization", "Proxy-Authorization")):
                    self.send_error(403)
                    return
                super().respond(head)

        self.RequestHandlerClass = Request


def require_name(server_tls, name):
    def sni(sock, requested, ctx):
        if requested != name:
            return ssl.ALERT_DESCRIPTION_UNRECOGNIZED_NAME
        return None
    server_tls.sni_callback = sni


def exchange(server, client, sni, route="/gis", headers=None):
    # The test uses a private ephemeral listener and emulates the proposed Host.
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
        sock.settimeout(12)
        sock.connect(("127.0.0.1", server.server_port))
        with client.wrap_socket(sock, server_hostname=sni) as tls:
            m.require(tls.version() in {"TLSv1.2", "TLSv1.3"}, "TLS version")
            m.require(tls.getpeercert()["subjectAltName"] == (("DNS", sni),), "wrong SAN")
            fields = ["Host: " + server.authority] if headers is None else headers
            raw = "\r\n".join(["GET " + route + " HTTP/1.1", *fields, "Connection: close", "", ""])
            tls.sendall(raw.encode("ascii"))
            with http.client.HTTPResponse(tls) as response:
                response.begin()
                m.require(response.getheader("Set-Cookie") is None and
                          response.getheader("Location") is None and
                          response.getheader("Access-Control-Allow-Origin") is None and
                          response.getheader("Cache-Control") == "no-store" and
                          response.getheader("Cross-Origin-Resource-Policy") == "same-origin" and
                          response.getheader("Referrer-Policy") == "no-referrer", "header boundary")
                return response.status, response.read(), tls.version()


def main():
    m.require(os.geteuid() > 0, "unprivileged test")
    name = os.environ["GIS_V2_TEST_NAME"]
    m.require(re.fullmatch(r"gis-test-[a-f0-9]{8}\.internal", name), "dedicated private name")
    lab = Path(os.environ["GIS_V2_TEST341_PACK"])
    bundle = read341(lab / "test-341")
    with tempfile.TemporaryDirectory(prefix="gis-test-tls-") as tmp:
        client, tls = temporary_tls(Path(tmp), name)
    result = {"scope": "MAC_LOOPBACK_ONLY_NO_DNS", "source": CANDIDATE.source_commit,
              "sha256": CANDIDATE.sha256, "start": datetime.now(timezone.utc).isoformat(),
              "port_in_host_header": 9443, "tls_certificate": "temporary single DNS SAN",
              "install_authorized": False, "release_authorized": False, "checks": []}
    passed = result["checks"].append
    with running(NamedLab(bundle, tls, name)) as service:
        # Test client name validation independently, before enforcing server SNI.
        try:
            exchange(service, client, "wrong.invalid")
        except ssl.SSLCertVerificationError as e:
            m.require(e.verify_code == 62, "unexpected certificate failure")
            passed("unrelated hostname rejected by TLS client")
        else:
            raise m.Stop("accepted wrong name")
        require_name(tls, name)
        try:
            exchange(service, client, "other.invalid")
        except ssl.SSLError as e:
            m.require("UNRECOGNIZED_NAME" in str(e.reason), "expected TLS SNI alert")
            passed("unrecognized SNI refused")
        else:
            raise m.Stop("wrong SNI accepted")
        try:
            exchange(service, client, "127.0.0.1")
        except ssl.SSLError as e:
            m.require("UNRECOGNIZED_NAME" in str(e.reason), "missing SNI alert")
            passed("IP / absent SNI refused")
        else:
            raise m.Stop("IP accepted")
        try:
            exchange(service, ssl.SSLContext(ssl.PROTOCOL_TLS_CLIENT), name)
        except ssl.SSLCertVerificationError:
            passed("trust not inherited by a fresh client")
        else:
            raise m.Stop("unexpected trust")
        for route, digest in {"/gis": CANDIDATE.sha256, **PINS}.items():
            status, data, version = exchange(service, client, name, route + "?v=341")
            m.require(status == 200 and m.sha(data) == digest, "wrong response")
            passed("exact " + route)
            result["tls_version"] = version
        host = "Host: " + service.authority
        for title, fields, expected in [
            ("missing host", [], 421), ("duplicate host", [host, host], 421),
            ("default port", ["Host: " + name], 421),
            ("other service", ["Host: " + name + ":8443"], 421),
            ("other name", ["Host: other.invalid:9443"], 421),
            ("cookie", [host, "Cookie: fixture=1"], 403),
            ("authorization", [host, "Authorization: fixture"], 403),
            ("proxy authorization", [host, "Proxy-Authorization: fixture"], 403)
        ]:
            status, body, _ = exchange(service, client, name, headers=fields)
            m.require(status == expected and len(body) < 4096, "unexpected " + title)
            passed(title + " refused")
        for path in ("/", "/.git/config", "/TEST-ONLY.json", "/_routing/gh/info", "/ors/status"):
            m.require(exchange(service, client, name, path)[0] == 404, "unexpected path")
            passed("no route " + path)
    result.update(status="PASS_SCOPED", completed=datetime.now(timezone.utc).isoformat())
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
