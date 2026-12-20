"""Local delivery of pinned HTML, with synthetic authority and network.

Requires the Git object for the unmerged Voyager candidate. No production
approval, SSH connection, key, browser profile or update to Git refs.
"""
from dataclasses import asdict
import io
from pathlib import Path
import stat
import subprocess
import tempfile
import unittest

import artifact_publisher as store
import deliver_signed as client
import emergency_337 as emergency
import publication_model as model
import release_intake as intake

VOYAGER = model.Identity("1ff5465fcbea80647a17ccb2374a24a9e6f45ea9",
                         "1c6b8d4957f3efa40e80b989158d4cc25c9f47b9",
                         "ea31cb68d3ef6a0b9d40027ef0af78a94df651f902c73fd143b3150765738d77",
                         11581237, 346, "GIS-CARTO-WEB-A")
HEAD = "d"*40


def pinned(identity):
    ref = identity.source_commit + ":" + model.RUNTIME
    data = subprocess.check_output(["git", "--no-lazy-fetch", "show", ref])
    oid = subprocess.check_output(["git", "rev-parse", ref], text=True).strip()
    model.require(oid == identity.git_blob_oid, "fixture object mismatch")
    snap = model.Snapshot(identity, data)
    snap.validate()
    return snap


def put(path, data, mode):
    path.write_bytes(data)
    path.chmod(mode)


class LocalSequence(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.old = pinned(emergency.ORIGINAL)
        cls.first = pinned(emergency.TARGET)
        cls.second = pinned(VOYAGER)
        cls.offline = emergency.reconstruct(cls.old)

    def setUp(self):
        folder = tempfile.TemporaryDirectory(prefix="tmar-local-carto-")
        self.addCleanup(folder.cleanup)
        root = Path(folder.name)
        self.private = root/"private"
        self.claims = root/"attempts"
        self.record = self.private/store.STATE
        self.private.mkdir(mode=0o700)
        (root/"public").mkdir(mode=0o755)
        self.active = root/"public"/model.RUNTIME
        put(self.active, self.old.content, 0o644)
        put(self.record, store.encoded(asdict(self.old.identity)), 0o600)
        self.publisher = store.Publisher(root, self, self.proof, lambda: self.approval)
        self.failed = None
        self.responses = []

    def observe(self, manifest, content):
        snap = model.candidate_identity(manifest, content)
        self.assertIn(snap.identity, (self.first.identity, self.second.identity))
        return model.AuthorityObservation(model.REPO, HEAD, snap.identity, True, True, True)

    def fresh_main(self):
        return HEAD

    def proof(self, snap):
        self.assertEqual(self.active.read_bytes(), snap.content)
        i = snap.identity
        return model.EndpointProof(200, 200, i.sha256, i.sha256, i.size_bytes, i.size_bytes,
                                   True, self.failed != i)

    def local_transport(self, command, frame, timeout):
        self.assertEqual(command, client.RELAY)
        status = intake.submit(self.publisher, io.BytesIO(frame))
        self.responses.append(status)
        code = 0 if status == "TECHNICAL_RELEASE_VERIFIED" else 2
        return subprocess.CompletedProcess([], code, stdout=(status+"\n").encode())

    def send(self, prior, target, ticket):
        self.approval = model.Approval(target.identity, prior.identity, "PASS_SCOPED",
                                       "GPT_SUBSTITUTE_PASS_SCOPED", "LOCAL-ONLY", "e"*64, True)
        packet = dict(asdict(target.identity), schema=model.SCHEMA, filename=model.RUNTIME,
                      observed_local_main=HEAD, release_authorized=False,
                      scope="CANDIDATE_PREPARATION_ONLY")
        request = intake.encode_request(packet, target.content)
        client.deliver(self.claims, ticket*32, HEAD, request, self.local_transport)

    def assert_state(self, active, backups):
        self.assertEqual(self.active.read_bytes(), active.content)
        self.assertEqual(store.identity(store.decoded(self.record.read_bytes())), active.identity)
        self.assertFalse((self.private/store.JOURNAL).exists())
        for snap in backups:
            name = self.private/("backup-"+snap.identity.sha256+".html")
            self.assertEqual(name.read_bytes(), snap.content)
            self.assertEqual(stat.S_IMODE(name.stat().st_mode), 0o600)

    def test_sequential(self):
        self.send(self.old, self.first, "a")
        self.assert_state(self.first, (self.old, self.offline))
        self.send(self.first, self.second, "b")
        self.assert_state(self.second, (self.old, self.offline, self.first))
        self.assertEqual(self.responses, ["TECHNICAL_RELEASE_VERIFIED"]*2)

    def test_failure_after_switch_restores_345_and_prevents_replay(self):
        self.send(self.old, self.first, "a")
        self.failed = self.second.identity
        with self.assertRaises(model.Stop):
            self.send(self.first, self.second, "b")
        self.assert_state(self.first, (self.old, self.offline, self.first))
        with self.assertRaises(FileExistsError):
            self.send(self.first, self.second, "b")
        self.assertEqual(self.responses, ["TECHNICAL_RELEASE_VERIFIED", "ROLLED_BACK_VERIFIED"])

    def test_failed_first_switch_restores_only_offline_copy(self):
        self.failed = self.first.identity
        with self.assertRaises(model.Stop):
            self.send(self.old, self.first, "a")
        self.assert_state(self.offline, (self.old, self.offline))
        self.assertEqual(self.responses, ["ROLLED_BACK_VERIFIED"])

    def test_second_without_first_is_rejected(self):
        with self.assertRaises(model.Stop):
            self.send(self.first, self.second, "b")
        self.assert_state(self.old, ())
        self.assertEqual(self.responses, [])


if __name__ == "__main__":
    unittest.main()
