"""Test-only same-UID authority adapter for isolated fixture directories.

Not for production or use with a real release authority. Production uses
ProtectedApprovalReader with a distinct issuer and protected ancestor path.
"""
import os
import stat
import artifact_publisher as p
import publication_model as m


class FixtureApprovalReader:
    def __init__(self, fixture_directory):
        self.directory = os.fspath(fixture_directory)

    def __call__(self):
        fd = os.open(self.directory,os.O_RDONLY|os.O_DIRECTORY|os.O_NOFOLLOW)
        try:
            s = os.fstat(fd)
            m.require(s.st_uid == os.geteuid() and stat.S_IMODE(s.st_mode)==0o700,
                      "fixture authority directory metadata")
            record = p.read_owned_record(fd,p.APPROVAL,os.geteuid(),(0o600,),p.MAX_JSON)
            evidence = p.read_owned_record(fd,p.EVIDENCE,os.geteuid(),(0o600,),m.MAX_BYTES)
            return p.read_approval_records(record,evidence)
        finally:
            os.close(fd)
