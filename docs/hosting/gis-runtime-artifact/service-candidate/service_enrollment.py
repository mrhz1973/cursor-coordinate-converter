"""Owner authorisation for an independent, isolated TMAR GIS web signing service.

Two separate OpenSSH namespaces. No private-key access in this module.
A proof of possession alone grants no authority.
"""
from pathlib import Path
import base64
import hashlib
import json
import re
import subprocess
import tempfile
import time
from check_signer_possession import fingerprint, PRINCIPAL, CONTEXT, ProofSession

OWNER = "cfbdc7fe87e822f4c78e375524ff33b20e8aa25467cf283f3b52083a11b09450"
CONFIG = "c16c8fbb501a1380385dce492465a35fd0a01be3909aab2f0b145f92ebfb33fa"
RECEIPT = "cfffa7c9b85ea06ab5cc57a2d6201dc9ee87649fb6f4bf2183bbcec5a6dc87c9"
NS = "tmar-gis-web-delegation-v1"
RELEASE = "tmar-gis-release-v2"
PROOF = "tmar-gis-web-enrollment-v1"
AGE = 1800
CUSTODY = "IONOS:systemd:isolated-gis-web-signer"
CHAIN = "337>345>346>reviewed-successors"
def require(condition, label):
    if not condition:
        raise ValueError(label)

def sha(b):
    return hashlib.sha256(b).hexdigest()

def encode(x):
    return (json.dumps(x,sort_keys=True,allow_nan=False,separators=(',',':'))+"\n").encode('ascii')

def decode(raw, limit=65536):
    require(type(raw) is bytes and 0<len(raw)<=limit, "record bounds")
    value=json.loads(raw)
    require(type(value) is dict and encode(value)==raw, "single canonical object")
    return value

def verify(raw,sig,public,ns):
    fingerprint(public)
    require(ns in (NS,PROOF,RELEASE) and type(sig)==bytes and 0<len(sig)<=4096, "signature context")
    require(type(raw)==bytes and 0<len(raw)<=65536, "document bounds")
    with tempfile.TemporaryDirectory(prefix="tmargis-proof-") as t:
        a,s=Path(t)/"allowed",Path(t)/"signature"
        a.write_bytes(public)
        s.write_bytes(sig)
        result=subprocess.run(["/usr/bin/ssh-keygen","-Y","verify","-f",str(a),"-I",PRINCIPAL,
                               "-n",ns,"-s",str(s)],input=raw,stdout=subprocess.DEVNULL,
                              stderr=subprocess.DEVNULL,timeout=12,env={"PATH":"/usr/bin:/bin","LC_ALL":"C"})
        require(result.returncode==0,"signature rejected")

def request(owner, candidate, trusted_fingerprint, policy, head):
    require(sha(owner)==OWNER,"owner identity")
    return ProofSession(current_public=owner,proposed_public=candidate,expected_fingerprint=trusted_fingerprint,
                        configuration=CONFIG,receipt=RECEIPT,signing_policy=policy,head=head)

def grant(owner,candidate,challenge,proof,policy,head):
    require(sha(owner)==OWNER and candidate!=owner,"separate owner and service")
    challenge_data=decode(challenge,4096)
    require(type(head)==str and re.fullmatch("[a-f0-9]{40}",head) and type(policy)==str
            and re.fullmatch("[a-f0-9]{64}",policy),"head and policy")
    nonce=challenge_data["nonce"]
    issued=challenge_data["issued_at"]
    require(type(nonce)==str and re.fullmatch("[a-f0-9]{64}",nonce)
            and type(issued)==int and issued>0,"challenge fields")
    expected=dict(schema="TMAR_GIS_WEB_KEY_POSSESSION_V1",repository=CONTEXT,purpose="possession-only",
                  scope="GIS-web",ref="refs/heads/main",nonce=nonce,issued_at=issued,expires_at=issued+300,
                  head=head,active_fingerprint=fingerprint(owner),proposed_fingerprint=fingerprint(candidate),
                  configuration_sha256=CONFIG,migration_receipt_sha256=RECEIPT,signing_policy_sha256=policy)
    require(encode(expected)==challenge,"challenge binding")
    verify(challenge,proof,candidate,PROOF)
    return encode(dict(schema="TMAR_GIS_SERVICE_MANDATE_V1",scope="GIS-web",repository=CONTEXT,
        ref="refs/heads/main",head=head,owner=fingerprint(owner),service=fingerprint(candidate),
        issuer=PRINCIPAL,custodian=CUSTODY,namespace=RELEASE,chain=CHAIN,policy_sha256=policy,
        max_decision_seconds=86400,configuration_sha256=CONFIG,migration_receipt_sha256=RECEIPT,
        challenge_sha256=sha(challenge),proof_sha256=sha(proof),serial=nonce,
        registration_from=issued,registration_before=issued+AGE,
        revoke="root-stop-and-disable-signer-then-owner-authorised-rotation",
        allows_delegation=False,automatic_retry=False,operator_requested=True))

def verify_enrollment(owner,candidate,challenge,proof,policy,head,mandate,approval,*,registration):
    require(type(registration) is bool,"registration mode")
    require(grant(owner,candidate,challenge,proof,policy,head)==mandate,"mandate binding")
    verify(mandate,approval,owner,NS)
    doc=decode(mandate)
    if registration:
        require(doc['registration_from']<=int(time.time())<doc['registration_before'],"enrollment expired")
    return doc
