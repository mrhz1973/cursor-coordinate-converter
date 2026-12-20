"""Synthetic keys only. No account, SSH host, production trust or signed release is used."""
import json
from pathlib import Path
import tempfile
import time
import unittest
from unittest.mock import patch
import service_enrollment as en
import transition_plan as plan
from test_service_enrollment import lab_key,sign

class Transition(unittest.TestCase):
    def setUp(self):
        tmp=tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        a,self.owner=lab_key(tmp.name,"testowner")
        b,self.public=lab_key(tmp.name,"testworker")
        p=patch.object(en,"OWNER",en.sha(self.owner))
        p.start()
        self.addCleanup(p.stop)
        self.files={k:k.encode() for k in plan.PROGRAM}
        pin=en.sha(en.encode({k:en.sha(v) for k,v in self.files.items()}))
        s=en.request(self.owner,self.public,en.fingerprint(self.public),pin,plan.HISTORY)
        proof=sign(b,en.PROOF,s.challenge)
        self.assertEqual(s.verify(proof),"POSSESSION_ONLY_NOT_ENROLLED")
        doc=en.grant(self.owner,self.public,s.challenge,proof,pin,plan.HISTORY)
        signature=sign(a,en.NS,doc)
        accepted=en.encode(dict(schema="TMAR_GIS_PENDING_V1",issuer=en.fingerprint(self.public),
           configuration=en.CONFIG,received=int(time.time()),policy=pin,mandate=en.sha(doc),head=plan.HISTORY))
        self.rec=dict(zip(plan.PUBLIC,(self.owner,self.public,doc,signature,s.challenge,proof,accepted)))
        self.code={"module%d.py"%n:"1"*64 for n in range(21)}
    def test_complete_plan(self):
        c=en.decode(plan.configuration(self.rec,self.files,self.code))
        self.assertEqual(c["previous"],en.CONFIG)
        self.assertEqual(c["signer"],en.sha(self.public))
        self.assertEqual(c["code"],self.code)
    def test_incomplete(self):
        for k in plan.PUBLIC:
            rec=dict(self.rec)
            del rec[k]
            with self.assertRaises(ValueError):plan.verify_receipt(rec,self.files)
    def test_changed_program(self):
        for k in self.files:
            changed=dict(self.files)
            changed[k]+=b"\n"
            with self.assertRaises(ValueError):plan.verify_receipt(self.rec,changed)
    def test_receipt_must_be_exact(self):
        receipt=en.decode(self.rec["accepted.json"])
        for k,v in [("schema","other"),("head","3"*40),("received",0),("received",True),
                    ("received",int(time.time())+86300),("policy","0"*64),("extra","x")]:
            rec=dict(self.rec)
            rec["accepted.json"]=en.encode(dict(receipt,**{k:v}))
            with self.assertRaises(ValueError):plan.verify_receipt(rec,self.files)
    def test_missing_qualification(self):
        raw=plan.configuration(self.rec,self.files,self.code)
        expected=dict(record=raw,configuration_sha256=en.sha(raw),signer_sha256=en.sha(self.public),
                      client_sha256="b"*64,launcher_sha256="c"*64)
        with self.assertRaises(ValueError):plan.compare_live(expected,raw,{})
        with self.assertRaises(ValueError):plan.compare_live(expected,raw+b" ",{})
    def test_repeated_pin(self):
        with self.assertRaises(ValueError):plan.replace_once(b"pin\npin",b"pin",b"x")
        with self.assertRaises(ValueError):plan.replace_once(b"none",b"pin",b"x")
