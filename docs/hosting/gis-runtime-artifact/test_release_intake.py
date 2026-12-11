"""Offline bounded request parser tests."""
import io
import unittest
from dataclasses import asdict
import release_intake as r
import publication_model as m
import artifact_publisher as p

DATA = b"synthetic HTML"
ID = m.Identity("1"*40,"2"*40,m.sha(DATA),len(DATA),2,"FIXTURE")
MAN = dict(asdict(ID),schema=m.SCHEMA,filename=m.RUNTIME,
           observed_local_main="a"*40,release_authorized=False,
           scope="CANDIDATE_PREPARATION_ONLY")


class Publisher:
    def __init__(self):
        self.calls=[]
    def publish(self,manifest,content):
        self.calls.append((manifest,content))
        return "FIXTURE"


class IntakeTests(unittest.TestCase):
    def reject(self, data):
        pub=Publisher()
        with self.assertRaises((m.Stop,ValueError)):
            r.submit(pub,io.BytesIO(data))
        self.assertEqual(pub.calls,[])

    def frame(self, manifest, data=DATA, size=None):
        raw=p.encoded(manifest)
        return r.HEADER.pack(r.MAGIC,len(raw),len(data) if size is None else size)+raw+data

    def test_exact_frame(self):
        pub=Publisher()
        self.assertEqual(r.submit(pub,io.BytesIO(r.encode_request(MAN,DATA))),"FIXTURE")
        self.assertEqual(pub.calls,[(MAN,DATA)])

    def test_short_reads(self):
        class Short(io.BytesIO):
            def read(self,n):
                return super().read(min(n,3))
        self.assertEqual(r.parse_request(Short(r.encode_request(MAN,DATA))),(MAN,DATA))

    def test_wrong_version(self):
        self.reject(b"INVALID!"+r.encode_request(MAN,DATA)[8:])

    def test_short_header(self):
        self.reject(b"short")

    def test_huge_manifest(self):
        self.reject(r.HEADER.pack(r.MAGIC,r.MANIFEST_LIMIT+1,len(DATA)))

    def test_huge_payload(self):
        self.reject(r.HEADER.pack(r.MAGIC,10,m.MAX_BYTES+1))

    def test_truncated_payload(self):
        self.reject(r.encode_request(MAN,DATA)[:-1])

    def test_trailing_bytes(self):
        self.reject(r.encode_request(MAN,DATA)+b"x")

    def test_duplicate_json(self):
        raw=p.encoded(MAN).rstrip()
        raw=raw[:-1]+b',"release_authorized":false}'
        self.reject(r.HEADER.pack(r.MAGIC,len(raw),len(DATA))+raw+DATA)

    def test_invalid_utf8_manifest(self):
        raw=b"\xff"
        self.reject(r.HEADER.pack(r.MAGIC,len(raw),len(DATA))+raw+DATA)

    def test_excessive_json_nesting(self):
        raw=b"["*1500+b"0"+b"]"*1500
        self.reject(r.HEADER.pack(r.MAGIC,len(raw),len(DATA))+raw+DATA)

    def test_wrong_frame_length(self):
        self.reject(self.frame(MAN,size=len(DATA)-1))

    def test_wrong_hash(self):
        self.reject(self.frame(dict(MAN,sha256="0"*64)))

    def test_extra_destination(self):
        self.reject(self.frame(dict(MAN,destination="other.html")))

    def test_self_approval(self):
        self.reject(self.frame(dict(MAN,release_authorized=True)))

    def test_wrong_filename(self):
        self.reject(self.frame(dict(MAN,filename="different.html")))

    def test_extra_operation(self):
        self.reject(self.frame(dict(MAN,operation="recover")))


if __name__=="__main__":
    unittest.main(verbosity=2)
