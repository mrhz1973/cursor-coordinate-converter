"""Linux local-only entrypoint tests. No production paths or socket activation."""
from dataclasses import asdict
import os
from pathlib import Path
import socket
import tempfile
import threading
import time
import unittest

import artifact_publisher as p
from fixture_approval import FixtureApprovalReader
import publication_model as m
import release_entrypoint as e
import release_intake as intake
from test_artifact_publisher import OLD,NEW,MANIFEST,EVIDENCE_BYTES,Authority,proof,make_approval


class Stub:
    def __init__(self,outcome="TECHNICAL_RELEASE_VERIFIED",failure=None):
        self.outcome=outcome
        self.failure=failure
        self.calls=[]
    def publish(self,manifest,content):
        self.calls.append((manifest,content))
        if self.failure:self.failure()
        return self.outcome


class EntrypointTests(unittest.TestCase):
    def setUp(self):
        tmp=tempfile.TemporaryDirectory(prefix="tmar-entrypoint-test-")
        self.addCleanup(tmp.cleanup)
        self.root=Path(tmp.name)
        self.private=self.root/"private";self.private.mkdir(mode=0o700)
        self.fd=os.open(self.private,os.O_RDONLY|os.O_DIRECTORY)
        self.addCleanup(os.close,self.fd)
        self.latch=e.TransactionLatch(self.fd)
        self.server,self.client=socket.socketpair()
        self.addCleanup(self.server.close);self.addCleanup(self.client.close)
        self.frame=intake.encode_request(MANIFEST,NEW.content)
        self.uid=os.geteuid()
        self.pub=Stub()

    def send(self,data=None,eof=True):
        self.client.sendall(self.frame if data is None else data)
        if eof:self.client.shutdown(socket.SHUT_WR)

    def handle(self,**kwargs):
        return e.handle(self.server,self.pub,kwargs.pop("uid",self.uid),self.latch,**kwargs)

    def reply(self):
        self.client.settimeout(1)
        return self.client.recv(64)

    def test_kernel_peer_uid(self):
        self.assertEqual(e.peer_uid(self.server),self.uid)

    def test_success(self):
        self.send()
        self.assertEqual(self.handle(),"TECHNICAL_RELEASE_VERIFIED")
        self.assertEqual(self.reply(),e.SUCCESS)
        self.assertEqual(self.pub.calls,[(MANIFEST,NEW.content)])
        self.latch.idle()

    def test_wrong_uid(self):
        self.send()
        self.assertEqual(self.handle(uid=self.uid+1),"DENIED")
        self.assertEqual(self.reply(),e.DENIED)
        self.assertFalse(self.pub.calls);self.latch.idle()

    def test_bad_frame(self):
        self.send(b"bad")
        self.assertEqual(self.handle(),"REJECTED")
        self.assertEqual(self.reply(),e.REJECTED)
        self.assertFalse(self.pub.calls);self.latch.idle()

    def test_trailing_data(self):
        self.send(self.frame+b"x")
        self.assertEqual(self.handle(),"REJECTED")
        self.assertFalse(self.pub.calls);self.latch.idle()

    def test_requires_eof_with_deadline(self):
        self.send(eof=False)
        start=time.monotonic()
        self.assertEqual(self.handle(receive_seconds=.12),"REJECTED")
        self.assertLess(time.monotonic()-start,2)
        self.assertEqual(self.reply(),e.REJECTED)
        self.assertFalse(self.pub.calls);self.latch.idle()

    def test_publisher_error_latches(self):
        def fail():raise m.Stop("fixture failure")
        self.pub=Stub(failure=fail)
        self.send()
        with self.assertRaises(m.Stop):self.handle()
        self.assertEqual(self.reply(),e.STOP)
        e.TransactionLatch(self.fd).verify()
        with self.assertRaises(m.Stop):e.TransactionLatch(self.fd).idle()

    def test_rollback_latches(self):
        self.pub=Stub("ROLLED_BACK_VERIFIED")
        self.send()
        with self.assertRaises(m.Stop):self.handle()
        self.assertEqual(self.reply(),b"ROLLED_BACK_VERIFIED\n")
        self.latch.verify()

    def test_unknown_result_latches(self):
        self.pub=Stub("UNEXPECTED")
        self.send()
        with self.assertRaises(m.Stop):self.handle()
        self.assertEqual(self.reply(),e.STOP)
        self.latch.verify()

    def test_transaction_deadline_latches(self):
        self.pub=Stub(failure=lambda:time.sleep(2))
        self.send()
        with self.assertRaises(m.Stop):self.handle(transaction_seconds=.12)
        self.assertEqual(self.reply(),e.STOP)
        self.latch.verify()

    def test_response_lost_latches(self):
        self.send();self.client.close()
        with self.assertRaises(m.Stop):self.handle()
        self.latch.verify()

    def test_pending_journal_blocks(self):
        (self.private/p.JOURNAL).write_bytes(b"fixture")
        self.send()
        with self.assertRaises(m.Stop):self.handle()
        self.assertEqual(self.reply(),e.STOP)
        self.assertFalse(self.pub.calls)

    def test_symlink_latch_blocks(self):
        (self.private/self.latch.NAME).symlink_to("absent")
        with self.assertRaises(m.Stop):self.latch.idle()

    def test_latch_exclusive(self):
        self.latch.arm();self.latch.verify()
        with self.assertRaises(m.Stop):self.latch.arm()
        self.latch.finish();self.latch.idle()

    def test_real_local_publisher_pipeline(self):
        public=self.root/"public";public.mkdir(mode=0o755);public.chmod(0o755)
        def put(path,data,mode):
            path.write_bytes(data);path.chmod(mode)
        put(public/p.RUNTIME,OLD.content,0o644)
        put(self.private/p.STATE,p.encoded(asdict(OLD.identity)),0o600)
        put(self.private/p.APPROVAL,p.encoded(make_approval()),0o600)
        put(self.private/p.EVIDENCE,EVIDENCE_BYTES,0o600)
        self.pub=p.Publisher(self.root,Authority(),proof,FixtureApprovalReader(self.private))
        self.send()
        self.assertEqual(self.handle(),"TECHNICAL_RELEASE_VERIFIED")
        self.assertEqual(self.reply(),e.SUCCESS)
        self.assertEqual((public/p.RUNTIME).read_bytes(),NEW.content)
        self.assertEqual(p.decoded((self.private/p.STATE).read_bytes()),asdict(NEW.identity))
        self.latch.idle()


class RelayTests(unittest.TestCase):
    def exchange(self,response):
        client,server=socket.socketpair()
        self.addCleanup(client.close);self.addCleanup(server.close)
        rd,wr=os.pipe()
        self.addCleanup(os.close,rd)
        data=b"fixture transport bytes"
        os.write(wr,data);os.close(wr)
        received=[]
        def peer():
            while True:
                block=server.recv(4096)
                if not block:break
                received.append(block)
            server.sendall(response)
            server.shutdown(socket.SHUT_WR)
        thread=threading.Thread(target=peer)
        thread.start()
        try:
            return e.relay_stream(client,rd,send_seconds=1,wait_seconds=1)
        finally:
            thread.join(2)
            self.assertFalse(thread.is_alive())
            self.assertEqual(b"".join(received),data)

    def test_relay_success_and_half_close(self):
        self.assertEqual(self.exchange(e.SUCCESS),e.SUCCESS)

    def test_relay_rejects_unknown(self):
        with self.assertRaises(m.Stop):self.exchange(b"UNKNOWN\n")

    def test_relay_rejects_oversized(self):
        with self.assertRaises(m.Stop):self.exchange(b"x"*65)

    def test_relay_rejects_extra_data(self):
        with self.assertRaises(m.Stop):self.exchange(e.SUCCESS+b"x")


if __name__=="__main__":
    unittest.main()
