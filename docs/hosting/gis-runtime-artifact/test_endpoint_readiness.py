"""Readiness adapter unit tests; no remote connections."""
from email.message import Message
import io
from http.client import IncompleteRead
from urllib.error import HTTPError, URLError
import unittest

import endpoint_readiness as e
import publication_model as m

DATA=b"runtime fixture"
SNAP=m.Snapshot(m.Identity("a"*40,"b"*40,m.sha(DATA),len(DATA),1,"FIXTURE"),DATA)


class Response(io.BytesIO):
    def __init__(self, data=DATA, status=200, headers=None, wrong_url=False):
        super().__init__(data)
        self.status=status
        self.headers=Message()
        for name,value in (headers or []):
            self.headers[name]=value
        self.url=None
        self.wrong_url=wrong_url
    def geturl(self):
        return "https://other.invalid/" if self.wrong_url else self.url


class Opener:
    def __init__(self,responses):
        self.responses=iter(responses)
        self.requests=[]
    def open(self,request,timeout):
        self.requests.append((request,timeout))
        response=next(self.responses)
        if isinstance(response,Exception):
            raise response
        response.url=request.full_url
        return response


class ReadinessTests(unittest.TestCase):
    def check_proof(self,a,b,expected):
        probe=e.EndpointReadiness(timeout=3)
        probe.opener=Opener([a,b])
        proof=probe(SNAP)
        self.assertEqual(proof.matches(SNAP),expected)
        self.assertEqual([r.full_url for r,t in probe.opener.requests],
                         [e.HTTP_RUNTIME+"?v="+SNAP.identity.sha256[:12],
                          e.HTTPS_RUNTIME+"?v="+SNAP.identity.sha256[:12]])
        self.assertTrue(all(r.get_method()=="GET" and t==3 for r,t in probe.opener.requests))
        return proof

    def test_exact_bodies(self):
        self.check_proof(Response(),Response(),True)

    def test_exact_content_length(self):
        r=lambda:Response(headers=[("Content-Length",str(len(DATA)))])
        self.check_proof(r(),r(),True)

    def test_http_status_fail(self):
        self.check_proof(Response(status=503),Response(),False)

    def test_https_status_fail(self):
        self.check_proof(Response(),Response(status=404),False)

    def test_bad_hash(self):
        self.check_proof(Response(),Response(b"x"*len(DATA)),False)

    def test_short_body(self):
        self.check_proof(Response(),Response(DATA[:-1]),False)

    def test_oversize_body(self):
        self.check_proof(Response(DATA+b"x"),Response(),False)

    def test_wrong_length_header(self):
        self.check_proof(Response(headers=[("Content-Length","1")]),Response(),False)

    def test_duplicate_length_header(self):
        h=[("Content-Length",str(len(DATA))),("Content-Length",str(len(DATA)))]
        self.check_proof(Response(headers=h),Response(),False)

    def test_redirected_url(self):
        self.check_proof(Response(),Response(wrong_url=True),False)

    def test_encoded_response_rejected(self):
        self.check_proof(Response(),Response(headers=[("Content-Encoding","gzip")]),False)

    def test_transport_error(self):
        self.check_proof(URLError("fixture unavailable"),Response(),False)

    def test_incomplete_http_stream(self):
        class Incomplete(Response):
            def read(self,*args):
                raise IncompleteRead(b"partial",100)
        self.check_proof(Response(),Incomplete(),False)

    def test_redirect_error(self):
        failure=HTTPError(e.HTTP_RUNTIME,302,"redirect",Message(),io.BytesIO())
        self.check_proof(failure,Response(),False)


if __name__=="__main__":
    unittest.main(verbosity=2)
