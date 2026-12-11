"""Candidate read-only Git observation adapter for trusted publisher config.

Requires a separately maintained, trusted canonical checkout with its
origin/main already fetched. Does not fetch, install, sign approvals or
change Git config. No request-supplied remote or checkout. Actual approval
issuance and independent verification of QA evidence remain separate.
"""
import os
import subprocess
from pathlib import Path
import publication_model as m
import prepare_artifact as p

CANONICAL_URL = "https://github.com/mrhz1973/cursor-coordinate-converter.git"

# Ref/object/config substitutions must not turn a local fixture into a
# claim about canonical GitHub. Other Git config/environment and credential
# transport still need the future independent production qualification.
FORBIDDEN_ENV = {
    "GIT_DIR", "GIT_WORK_TREE", "GIT_INDEX_FILE", "GIT_COMMON_DIR",
    "GIT_NAMESPACE", "GIT_OBJECT_DIRECTORY", "GIT_ALTERNATE_OBJECT_DIRECTORIES",
    "GIT_REPLACE_REF_BASE", "GIT_CONFIG", "GIT_CONFIG_SYSTEM", "GIT_CONFIG_GLOBAL",
    "GIT_CONFIG_COUNT", "GIT_CONFIG_PARAMETERS", "GIT_SSL_NO_VERIFY",
}


class GitAuthority:
    def __init__(self, trusted_checkout):
        self.checkout = Path(trusted_checkout).resolve(strict=True)

    def _guard_context(self):
        m.require(not (FORBIDDEN_ENV & set(os.environ)),
                  "unqualified Git environment override")
        replacements = p.line(self.checkout, "for-each-ref",
                              "--format=%(refname)", "refs/replace")
        m.require(not replacements, "Git replacement refs not allowed")
        graft = Path(p.line(self.checkout, "rev-parse", "--git-path", "info/grafts"))
        if not graft.is_absolute():
            graft = self.checkout / graft
        m.require(not graft.exists() and not graft.is_symlink(), "Git grafts not allowed")
        rewrites = subprocess.run(
            ["git","-C",str(self.checkout),"config","--get-regexp",r"^url\..*\.insteadof$"],
            stdin=subprocess.DEVNULL,stdout=subprocess.PIPE,stderr=subprocess.PIPE,
            check=False,timeout=10)
        m.require(rewrites.returncode in (0,1), "Git URL rewrite inventory failed")
        for line in rewrites.stdout.decode("utf-8").splitlines():
            _, sep, prefix = line.partition(" ")
            m.require(sep and prefix and not CANONICAL_URL.startswith(prefix),
                      "canonical URL rewrite not allowed")

    def fresh_main(self):
        self._guard_context()
        # Canonical HTTPS target, ordinary certificate verification.
        # The deployment must provision a trusted process environment and
        # Git configuration; never instantiate from an untrusted caller.
        env = dict(os.environ, GIT_TERMINAL_PROMPT="0")
        result = subprocess.run(
            ["git","-C",str(self.checkout),"-c","http.sslVerify=true",
             "-c","http.followRedirects=false","-c","protocol.file.allow=never",
             "-c","protocol.ext.allow=never","ls-remote","--exit-code",
             CANONICAL_URL,"refs/heads/main"],
            stdin=subprocess.DEVNULL,stdout=subprocess.PIPE,stderr=subprocess.PIPE,
            check=False,timeout=30,env=env)
        m.require(result.returncode == 0,"remote verification failed")
        text = result.stdout.decode("ascii").strip()
        pieces = text.split("\t")
        m.require(len(pieces) == 2 and m.hexid(pieces[0],40) and
                  pieces[1] == "refs/heads/main","unexpected remote ref")
        return pieces[0]

    def observe(self, manifest, content):
        self._guard_context()
        snap = m.candidate_identity(manifest,content)
        i = snap.identity
        main = self.fresh_main()
        m.require(main == manifest["observed_local_main"],"HEAD drift")
        data, expected = p.candidate(
            self.checkout,i.source_commit,main,i.git_blob_oid,i.sha256,
            i.size_bytes,i.build,i.block_id)
        m.require(data == content and expected == manifest,"canonical bytes mismatch")
        m.require(self.fresh_main() == main,"HEAD drift during verification")
        return m.AuthorityObservation(m.REPO,main,i,True,True,True)
