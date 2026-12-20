from pathlib import Path
import tempfile
import time
import subprocess
import unittest
from unittest.mock import patch

import service_enrollment as se

def lab_key(d,name):
    f=Path(d)/name
    subprocess.run(["/usr/bin/ssh-keygen","-q","-t","ed25519","-C","synthetic-gis-lab",
                    "-f",str(f),"-N",""],check=True)
    ed,value,_=f.with_suffix(".pub").read_bytes().split()
    return f,se.PRINCIPAL.encode()+b" "+ed+b" "+value+b"\n"

def sign(f,namespace,raw):
    return subprocess.run(["/usr/bin/ssh-keygen","-Y","sign","-n",namespace,"-f",str(f),"-"],
                          input=raw,capture_output=True,check=True,timeout=10).stdout

class Lab(unittest.TestCase):
    def setUp(self):
        tmp=tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.owner,self.ownerpub=lab_key(tmp.name,"owner")
        self.worker,self.pub=lab_key(tmp.name,"worker")
        p=patch.object(se,"OWNER",se.sha(self.ownerpub))
        p.start()
        self.addCleanup(p.stop)
        self.params=[self.ownerpub,self.pub,se.fingerprint(self.pub),"d"*64,"a"*40]
        self.req=se.request(*self.params)
        self.proof=sign(self.worker,se.PROOF,self.req.challenge)
        self.inp=[self.ownerpub,self.pub,self.req.challenge,self.proof,"d"*64,"a"*40]
        self.raw=se.grant(*self.inp)
        self.sig=sign(self.owner,se.NS,self.raw)
    def test_owner(self):
        self.assertEqual(self.req.verify(self.proof),"POSSESSION_ONLY_NOT_ENROLLED")
        doc=se.verify_enrollment(*self.inp,self.raw,self.sig,registration=True)
        self.assertEqual(doc["namespace"],"tmar-gis-release-v2")
        self.assertFalse(doc["allows_delegation"])
        with self.assertRaises(ValueError):
            self.req.verify(self.proof)
    def test_wrong_namespace_and_self_delegation(self):
        for f,ns in [(self.owner,se.RELEASE),(self.owner,se.PROOF),(self.worker,se.NS)]:
            with self.assertRaises(ValueError):
                se.verify_enrollment(*self.inp,self.raw,sign(f,ns,self.raw),registration=True)
    def test_substitution(self):
        for i,v in enumerate([self.pub,self.ownerpub,self.req.challenge+b" ",self.sig,"e"*64,"b"*40]):
            args=list(self.inp)
            args[i]=v
            with self.assertRaises(ValueError):
                se.verify_enrollment(*args,self.raw,self.sig,registration=True)
    def test_scope_and_expiry(self):
        doc=se.decode(self.raw)
        for k,v in [("scope","all"),("automatic_retry",True),("chain","any"),
                    ("custodian","proposer"),("max_decision_seconds",999999)]:
            altered=se.encode(dict(doc,**{k:v}))
            with self.assertRaises(ValueError):
                se.verify_enrollment(*self.inp,altered,sign(self.owner,se.NS,altered),registration=True)
        with patch.object(time,"time",return_value=doc["registration_before"]):
            with self.assertRaises(ValueError):
                se.verify_enrollment(*self.inp,self.raw,self.sig,registration=True)
    def test_authenticated_fingerprint(self):
        with self.assertRaises(ValueError):
            se.request(self.ownerpub,self.pub,se.fingerprint(self.ownerpub),"d"*64,"a"*40)
        with self.assertRaises(ValueError):
            se.request(self.ownerpub,self.ownerpub,se.fingerprint(self.ownerpub),"d"*64,"a"*40)
    def test_cross_session(self):
        more=se.request(*self.params)
        with self.assertRaises(ValueError):
            more.verify(self.proof)
        with self.assertRaises(ValueError):
            se.grant(self.ownerpub,self.pub,more.challenge,self.proof,"d"*64,"a"*40)
    def test_wrong_owner(self):
        with self.assertRaises(ValueError):
            se.request(self.pub,self.ownerpub,se.fingerprint(self.ownerpub),"d"*64,"a"*40)

if __name__=="__main__":
    unittest.main()
