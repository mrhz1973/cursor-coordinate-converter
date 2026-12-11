"""Read-only verification of the two documented GIS runtime endpoints.

Fixed endpoints, no redirects or proxies, normal TLS validation, bounded
response hashing. No service control, credentials, provider calls, or
deployment. A separate integration gate verifies the effective service.
"""
from dataclasses import dataclass
import hashlib
from http.client import HTTPException
import ssl
from urllib.error import HTTPError, URLError
from urllib.request import (Request, build_opener, HTTPRedirectHandler,
                            ProxyHandler, HTTPSHandler)

import publication_model as m

HTTP_RUNTIME = "http://100.99.54.93:8000/coordinate_converter%20Claude.html"
HTTPS_RUNTIME = "https://ionos-n8n-new.tailc01234.ts.net/gis"


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


@dataclass(frozen=True)
class Result:
    status: int
    sha256: str
    size_bytes: int
    verified_url: bool


def unavailable(status=0):
    return Result(status, "", 0, False)


class EndpointReadiness:
    def __init__(self, timeout=20):
        m.require(type(timeout) is int and 1 <= timeout <= 60, "invalid timeout")
        self.timeout = timeout
        self.opener = build_opener(
            ProxyHandler({}), NoRedirect(),
            HTTPSHandler(context=ssl.create_default_context()))

    def _get(self, base, identity):
        # Only constants from this module are used by __call__.
        url = base + "?v=" + identity.sha256[:12]
        request = Request(url, method="GET", headers={
            "Accept-Encoding": "identity", "Cache-Control": "no-cache",
            "Connection": "close", "User-Agent": "TMAR-GIS-release-readiness/1",
        })
        try:
            with self.opener.open(request, timeout=self.timeout) as response:
                if response.status != 200 or response.geturl() != url:
                    return unavailable(response.status)
                encodings = response.headers.get_all("Content-Encoding", [])
                if encodings not in ([], ["identity"]):
                    return unavailable(200)
                lengths = response.headers.get_all("Content-Length", [])
                if len(lengths) > 1:
                    return unavailable(200)
                if lengths and lengths[0] != str(identity.size_bytes):
                    return unavailable(200)
                digest = hashlib.sha256()
                total = 0
                while total <= identity.size_bytes:
                    chunk = response.read(min(1024*1024, identity.size_bytes-total+1))
                    if not chunk:
                        break
                    total += len(chunk)
                    if total > identity.size_bytes:
                        return Result(200, "", total, True)
                    digest.update(chunk)
                return Result(200, digest.hexdigest(), total, True)
        except HTTPError as exc:
            try:
                return unavailable(exc.code)
            finally:
                exc.close()
        except (URLError, OSError, TimeoutError, ValueError, HTTPException):
            return unavailable()

    def __call__(self, snapshot):
        snapshot.validate()
        i = snapshot.identity
        h = self._get(HTTP_RUNTIME, i)
        s = self._get(HTTPS_RUNTIME, i)
        origins = h.verified_url and s.verified_url
        ready = (origins and h.status == s.status == 200 and
                 h.sha256 == s.sha256 == i.sha256 and
                 h.size_bytes == s.size_bytes == i.size_bytes)
        return m.EndpointProof(h.status, s.status, h.sha256, s.sha256,
                               h.size_bytes, s.size_bytes, origins, ready)
