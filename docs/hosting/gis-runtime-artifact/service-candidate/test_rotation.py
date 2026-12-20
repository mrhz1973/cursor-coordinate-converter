import unittest

import rotation
from service_enrollment import require

class Synthetic:
    def __init__(self):
        self.old=dict(authority=b"old key",config=b"old configuration")
        self.new=dict(authority=b"approved service",config=b"new configuration")
        self.values=self.old.copy()
        self.journal=[]
        self.until=None
        self.history=[]
        self.closed=False
        self.busy=False
        self.rot=rotation.Rotation(self,b"synthetic owner receipt",self.old,self.new)
    def op(self,s):
        self.history.append(s)
        if self.until==len(self.history):
            self.until=None
            raise RuntimeError(s)
    def record(self,raw):
        self.op("write")
        self.journal.append(raw)
    def last(self):return self.journal[-1] if self.journal else None
    def no_pending(self):
        require(not self.busy,"pending")
        self.op("no pending")
    def close_inputs(self):
        self.closed=True
        self.op("close")
    def require_idle(self):
        require(self.closed and not self.busy,"not idle")
        self.op("idle")
    def read(self,k):return self.values[k]
    def backup_matches(self,old):
        require(self.old==old,"backup")
        self.op("backup")
    def replace_checked(self,k,current,want):
        require(not self.busy and self.closed and self.values[k]==current,"unsafe change")
        self.values[k]=want
        self.op("replace "+k)
    def assert_profile(self,v):
        require(v==self.values,"bad profile")
        self.op("pin")
    def verify_original(self):
        self.assert_profile(self.old)
        self.op("old verified")
    def verify_original_ready(self):
        require(not self.closed,"closed")
        self.verify_original()
    def enable_original(self):
        self.assert_profile(self.old)
        self.closed=False
        self.op("old enabled")
    def verify_prepared(self,s):
        require(s==rotation.sha(b"synthetic owner receipt"),"wrong signed registration")
        self.op("owner")
    def verify_credential(self):self.op("in-unit possession")
    def qualify_isolated(self):
        self.require_idle()
        self.assert_profile(self.new)
        self.op("isolated")
    def verify_public_projection(self):
        self.op("marker")
    def open_verified(self):
        require(self.history.count("marker")==2 and self.history.count("isolated")==2,"incomplete")
        self.closed=False
        self.op("open")
    def confirm_live(self):
        self.assert_profile(self.new)
        self.op("live")

class TestRotation(unittest.TestCase):
    def test_transition(self):
        f=Synthetic()
        f.rot.run()
        self.assertEqual(f.rot.phase(),rotation.CONFIRMED)
        self.assertEqual(f.new,f.values)
        self.assertFalse(f.closed)
        self.assertIn("old verified",f.history)
        with self.assertRaises(ValueError):f.rot.run()
        with self.assertRaises(ValueError):f.rot.recover()
    def test_fault_at_every_step(self):
        ref=Synthetic()
        ref.rot.run()
        self.assertGreater(len(ref.history),35)
        for i in range(len(ref.history)):
            with self.subTest(point=i+1):
                f=Synthetic()
                f.until=i+1
                with self.assertRaises(RuntimeError):f.rot.run()
                self.assertEqual(f.values,f.old)
                self.assertFalse(f.closed)
                self.assertIn(f.rot.phase(),(None,rotation.REVERTED))
    def test_irregular_shutdown(self):
        for state in rotation.STATES[:-2]:
            for bits in range(4):
                with self.subTest(state=state,bits=bits):
                    f=Synthetic()
                    f.rot.mark(state)
                    f.values={k:(f.old[k] if bits&(1<<i) else f.new[k]) for i,k in enumerate(f.old)}
                    f.rot.recover()
                    self.assertEqual(f.values,f.old)
                    self.assertEqual(f.rot.phase(),rotation.REVERTED)
    def test_other_job(self):
        f=Synthetic()
        f.rot.mark(rotation.ARMED)
        f.busy=True
        with self.assertRaises(ValueError):f.rot.recover()
        self.assertNotIn("close",f.history)
    def test_unknown_profile(self):
        f=Synthetic()
        f.rot.mark(rotation.ARMED)
        f.values=dict(authority=f.new['authority'],config=b"unidentified")
        with self.assertRaises(ValueError):f.rot.recover()
        self.assertTrue(f.closed)
        self.assertFalse(any(n.startswith("replace") for n in f.history))
    def test_changed_mandate(self):
        f=Synthetic()
        f.rot.mark(rotation.ARMED)
        wrong=rotation.Rotation(f,b"other",f.old,f.new)
        with self.assertRaises(ValueError):wrong.recover()
        self.assertNotIn("close",f.history)
