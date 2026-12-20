"""Faults at the proposer boundary. No real credentials or submissions."""
from pathlib import Path
import subprocess
import tempfile
import time
import unittest
from unittest.mock import Mock, patch

import deliver_signed as client

HEAD = "a"*40
KEY = "c"*32
EXPECTED = dict(trust="d"*64, config="b"*64)
NOW = dict(EXPECTED, boot="boot", state="inactive", result="success",
           head=HEAD, tracking=HEAD, exitcode="1", status="0", start=80, end=90, now=100)
FRESH = dict(NOW, start=101, end=130, now=140)
STOP = client.model.Stop


class Delivery(unittest.TestCase):
    def wait(self, *rows, expires=None):
        observe = Mock(side_effect=rows)
        client.wait_issuer(HEAD, EXPECTED, expires or int(time.time())+600,
                           observe=observe, pause=lambda x: None)
        self.assertEqual(observe.call_count, len(rows))

    def test_wait_for_new_issuance_on_same_head(self):
        self.wait(dict(NOW, head="b"*40), NOW, NOW,
                  dict(FRESH, state="activating", end=0), FRESH)

    def test_monotonic_and_service_failures(self):
        for change in (dict(boot="new"), dict(result="timeout"), dict(exitcode="2"),
                       dict(status="1"), dict(state="failed"), dict(now=99), dict(end=0),
                       dict(head="e"*40), dict(tracking="e"*40), dict(config="f"*64),
                       dict(trust="a"*64), dict(end=150)):
            with self.subTest(change=change), self.assertRaises(STOP):
                self.wait(NOW, dict(FRESH, **change))

    def test_expiry(self):
        with self.assertRaises(STOP):
            self.wait(NOW, expires=int(time.time())+120)

    def test_issuer_timeout(self):
        with patch.object(client.time, "monotonic", side_effect=[0, 1000]), self.assertRaises(STOP):
            self.wait(NOW)

    def test_delivery_consumes_claim_even_when_disconnected(self):
        for status, response in ((0, client.SUCCESS), (255, b""), (0, b"wrong\n"),
                                 (1, client.SUCCESS), (2, b"ROLLED_BACK_VERIFIED\n"),
                                 (None, b"timeout")):
            with self.subTest(status=status, response=response), tempfile.TemporaryDirectory() as d:
                folder = Path(d)/"attempts"
                send = Mock(return_value=subprocess.CompletedProcess([], status, stdout=response))
                if status is None:
                    send.side_effect = subprocess.TimeoutExpired("ssh", 415)
                def perform():
                    client.deliver(folder, KEY, HEAD, b"opaque", send)
                if (status, response) == (0, client.SUCCESS):
                    perform()
                else:
                    with self.assertRaises((STOP, subprocess.TimeoutExpired)):
                        perform()
                with self.assertRaises(FileExistsError):
                    perform()
                send.assert_called_once_with(client.RELAY, b"opaque", 415)
                self.assertNotIn(b"opaque", (folder/KEY).read_bytes())

    def test_no_submission_without_a_signed_decision(self):
        with patch.object(client, "prepare", side_effect=STOP("missing signature")), \
                patch.object(client, "deliver") as send, self.assertRaises(STOP):
            client.run(Path.cwd(), HEAD)
        send.assert_not_called()

    def test_parent_sync_failure_prevents_first_send(self):
        with tempfile.TemporaryDirectory() as d:
            folder = Path(d)/"attempts"
            send = Mock()
            actual = client.os.fsync
            def interrupted(fd):
                if client.os.fstat(fd).st_ino == Path(d).stat().st_ino:
                    raise OSError("parent sync failed")
                actual(fd)
            with patch.object(client.os, "fsync", side_effect=interrupted), self.assertRaises(OSError):
                client.deliver(folder, KEY, HEAD, b"opaque", send)
            self.assertFalse((folder/KEY).exists())
            send.assert_not_called()

    def test_private_directory(self):
        with tempfile.TemporaryDirectory() as d:
            folder = Path(d)/"bad"
            folder.symlink_to(d)
            with self.assertRaises(OSError):
                client.claim(folder, KEY, HEAD, b"")

    def test_native_http_strict(self):
        identity = client.authority.first.BASELINE
        for data, status in ((b"x\n200|0|text/html; charset=utf-8", 0), (b"x\n200|1|text/html", 0),
                             (b"x\n302|0|text/html", 0), (b"x\n200|0|text/html", 18)):
            response = subprocess.CompletedProcess([], status, stdout=data)
            with patch.object(client.subprocess, "run", return_value=response):
                if b"charset" in data:
                    self.assertEqual(client.observe_url(client.readiness.HTTPS_RUNTIME, identity),
                                     (client.model.sha(b"x"), 1))
                else:
                    with self.assertRaises(STOP):
                        client.observe_url(client.readiness.HTTPS_RUNTIME, identity)


if __name__ == "__main__":
    unittest.main()
