"""Exercise the delivery launcher's error handling without a network or SSH."""
import hashlib
import os
from pathlib import Path
import subprocess
import tempfile
import unittest

HEAD = "a"*40
TARGET = hashlib.sha256(b"html").hexdigest()
HERE = Path(__file__).resolve().parent


class Launcher(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory(prefix="gis-launcher-test-")
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        (self.root / ".ssh").mkdir()
        (self.root / ".ssh/tmar-gis-deploy.conf").touch()
        self.log = self.root / "log"
        self.launcher = self.root / "launcher"
        data = (HERE / "deliver_signed.sh").read_text()
        self.assertIn("ssh_client=/usr/bin/ssh", data)
        self.assertIn("timeout -k 15 2400", data)
        data = data.replace("ssh_client=/usr/bin/ssh", 'ssh_client="$HOME/transport"')
        data = data.replace("timeout -k 15 2400", "timeout -k 1 1")
        self.launcher.write_text(data)
        self.fake("uname", "echo Darwin")
        self.fake("git", r"""
echo "git $*" >>"$HOME/log"
case "$1" in
rev-parse) echo "$REF" ;;
remote) echo https://github.com/mrhz1973/cursor-coordinate-converter.git ;;
-c) printf '%s\trefs/heads/main\n' "$REF" ;;
ls-tree) echo "100644 blob 123" ;;
cat-file)
    case "$3" in
        *html) test "$STATE" != missing || exit 1; printf html ;;
        *py) cat "$SOURCE" ;;
        *) exit 1 ;;
    esac ;;
*) exit 1 ;;
esac
""")
        self.fake("transport", r"""
echo transport >>"$HOME/log"
cat >/dev/null
case "$STATE" in
    timeout) exec sleep 8 ;;
    inspect) echo "GIS_HOST_CHECK $REF NO_SIGNED_DECISION" ;;
    failure) exit 2 ;;
    *) echo "GIS_CLIENT_VERIFIED 345 $EXPECTED $REF" ;;
esac
""")

    def fake(self, name, body):
        path = self.root / name
        path.write_text("#!/bin/sh\nset -eu\n" + body + "\n")
        path.chmod(0o700)

    def invoke(self, state):
        result = subprocess.run(
            ["/bin/bash", str(self.launcher), "check" if state == "inspect" else "deliver", HEAD],
            cwd=self.root, timeout=6, capture_output=True, text=True,
            env=dict(HOME=str(self.root), PATH=str(self.root)+":/usr/bin:/bin",
                     SOURCE=str(HERE/"deliver_signed.py"), REF=HEAD, STATE=state,
                     EXPECTED="0"*64 if state == "mismatch" else TARGET))
        return result, self.log.read_text().splitlines()

    def test_missing_stops_before_transport(self):
        result, calls = self.invoke("missing")
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("Cannot read target before submission", result.stderr)
        self.assertNotIn("transport", calls)

    def test_no_fetch_after_remote_success(self):
        result, calls = self.invoke("success")
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(calls.count("transport"), 1)
        self.assertTrue(any("html" in line for line in calls[:calls.index("transport")]))
        self.assertFalse(any("html" in line for line in calls[calls.index("transport"):]))

    def test_no_target_fetch_on_check(self):
        result, calls = self.invoke("inspect")
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertFalse(any("html" in line for line in calls))

    def test_transport_timeout(self):
        result, calls = self.invoke("timeout")
        self.assertIn("Do not retry", result.stderr)
        self.assertNotEqual(result.returncode, 0)
        self.assertEqual(calls.count("transport"), 1)

    def test_response_mismatch(self):
        result, calls = self.invoke("mismatch")
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("Do not retry", result.stderr)
        self.assertEqual(calls.count("transport"), 1)

    def test_transport_failure(self):
        result, calls = self.invoke("failure")
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("Do not retry", result.stderr)
        self.assertEqual(calls.count("transport"), 1)


if __name__ == "__main__":
    unittest.main()
