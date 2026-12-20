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
            client.dispatch(Path.cwd(), HEAD, Path("does-not-exist"), Mock(), Mock())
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


    def test_check_never_dispatches_even_when_signature_is_present(self):
        for state in ("NO_SIGNED_DECISION", "SIGNATURE_PRESENT_NOT_AUTHORIZATION"):
            with patch.object(client, "host_context", return_value=(Path("/repo"), Path("/claims"))), \
                    patch.object(client, "host_wait", return_value=NOW), \
                    patch.object(client, "check_status", return_value=state), \
                    patch.object(client, "dispatch") as call:
                client.host_main("--host-check", HEAD)
                call.assert_not_called()

    def test_host_refuses_unsigned_missing_and_wrong_arguments(self):
        with patch.object(client, "host_context", return_value=(Path("/repo"), Path("/claims"))), \
                patch.object(client, "host_wait", return_value=NOW), \
                patch.object(client, "check_status", return_value="NO_SIGNED_DECISION"), \
                patch.object(client, "dispatch") as call:
            for mode, value in [("--host-deliver", HEAD), ("--host-check", "n"*40),
                                ("--unknown", HEAD), ("--host-deliver", HEAD+";")]:
                with self.assertRaises(STOP):
                    client.host_main(mode, value)
            call.assert_not_called()

    def test_reject_unverified_signature_and_drift_before_claim(self):
        pin = client.model.sha(b"code")
        current = dict(NOW, trust=client.TRUST_SHA, issuer=pin, relay=pin, unit=pin)
        gate = client.store.encoded({"configuration_sha256":NOW["config"]})
        for altered in ({"relay":"0"*64}, {"tracking":"a"*39+"0"}, {"config":"0"*64}, {}):
            with patch.object(client.authority, "blob", side_effect=[b"code"]*3+[gate,b"{}",b"bad",b"key"]), \
                    patch.object(client.authority, "verify_signature", side_effect=STOP("invalid")), \
                    patch.object(client, "deliver") as send, self.assertRaises(STOP):
                client.check_status(Path("/repo"),HEAD,dict(current,**altered))
            send.assert_not_called()
        with patch.object(client.authority, "blob", side_effect=[b"code"]*3+[gate,b"{}",None]), \
                self.assertRaisesRegex(STOP, "incomplete signed pair"):
            client.check_status(Path("/repo"),HEAD,current)

    def test_host_exactly_one_shared_claim_on_concurrent_calls(self):
        import concurrent.futures
        import threading
        ready = threading.Barrier(2)
        send = Mock(return_value=subprocess.CompletedProcess([], 0, stdout=client.SUCCESS))
        def attempt(path):
            ready.wait(timeout=5)
            try:
                client.deliver(path, KEY, HEAD, b"opaque", send)
                return "submitted"
            except FileExistsError:
                return "already claimed"
        with tempfile.TemporaryDirectory() as d:
            folder = Path(d)/"shared"
            with concurrent.futures.ThreadPoolExecutor(2) as pool:
                self.assertCountEqual(pool.map(attempt, (folder, folder)), ["submitted", "already claimed"])
            send.assert_called_once_with(client.RELAY, b"opaque", 415)
            with self.assertRaises(FileExistsError):
                client.deliver(folder, KEY, HEAD, b"opaque", send)
            self.assertEqual(send.call_count,1)

    def test_only_local_fixed_binary_relay(self):
        with patch.object(client.subprocess, "run") as call:
            with self.assertRaises(STOP):
                client.submit_host("other", b"xx", 415)
            call.assert_not_called()
            client.submit_host(client.RELAY,b"\0\r\n\xff",415)
            self.assertEqual(call.call_args.args[0],["/usr/bin/python3","-EsSB",
                "/opt/tmar-gis-artifact/release_entrypoint.py","relay"])
            self.assertEqual(call.call_args.kwargs["input"],b"\0\r\n\xff")

    def test_reject_host_signer_or_main_change(self):
        with patch.object(client.git_authority.GitAuthority, "fresh_main", return_value=HEAD), \
                patch.object(client,"observe_host",return_value=dict(NOW,trust="x"*64)), \
                self.assertRaisesRegex(STOP,"unknown host signer"):
            client.host_wait(Path.cwd(), HEAD)
        with patch.object(client.git_authority.GitAuthority, "fresh_main", return_value="b"*40), \
                patch.object(client,"observe_host") as read, self.assertRaises(STOP):
            client.host_wait(Path.cwd(), HEAD)
        read.assert_not_called()


if __name__ == "__main__":
    unittest.main()
