"""Deterministic cross-check of a proposed public GIS signer transition.

Pure verification. Does not install trust, write Git, issue a decision or read a private key.
The live gate remains unchanged until a separate, independently reviewed activation.
"""
import base64
import hashlib
import json
import re
from service_enrollment import require, sha, encode, decode, verify_enrollment, fingerprint
import service_enrollment as en
from check_signer_possession import PRINCIPAL

PROGRAM=("service_policy.py","service_enrollment.py","check_signer_possession.py",
         "tmar-gis-web-signer.service","tmar-gis-web-signer.timer")
PUBLIC=("owner","service","mandate.json","approval","challenge","proof","accepted.json")
OLD_CLIENT="aacdc1ffc1f4404e16f1b5b154dd676947b1ff5aadf031e293087ec99cf1c76e"
OLD_INSTALLER="42a0f6d98e57e622d58180691b0c511b34a1c5581c1efc6511a8c25c0ad2359f"
HISTORY="ee6f470c10c777b9d7a824c6488edaaa3b579950"

def verify_receipt(records, programs):
    require(set(records)==set(PUBLIC),"public records")
    require(set(programs)==set(PROGRAM),"program set")
    policy=sha(encode({k:sha(programs[k]) for k in PROGRAM}))
    owner,service,mandate,approval,challenge,proof,receipt=(records[k] for k in PUBLIC)
    doc=verify_enrollment(owner,service,challenge,proof,policy,HISTORY,mandate,approval,registration=False)
    accept=decode(receipt,4096)
    require(type(accept["received"]) is int and doc["registration_from"]<=accept["received"]<
            doc["registration_before"],"receipt time")
    wanted=dict(schema="TMAR_GIS_PENDING_V1",issuer=fingerprint(service),configuration=en.CONFIG,
                received=accept["received"],policy=policy,mandate=sha(mandate),head=HISTORY)
    require(encode(wanted)==receipt,"authenticated registration")
    return policy

def configuration(records,programs,code):
    policy=verify_receipt(records,programs)
    require(type(code)==dict and len(code)==21 and all(
            re.fullmatch(r"[a-z0-9_]+\.py",k) and re.fullmatch("[a-f0-9]{64}",v)
            for k,v in code.items()),"installed code set")
    return encode(dict(schema="TMAR_GIS_ENROLLED_CONFIGURATION_V1",previous=en.CONFIG,
                       signer=sha(records["service"]),mandate=sha(records["mandate.json"]),
                       policy=policy,code=code))

def replace_once(b,old,new):
    require(b.count(old)==1 and old!=new,"pin occurrence")
    return b.replace(old,new)

def projected(records,programs,code,old_receipt,old_client,old_caller):
    require(sha(old_receipt)==en.RECEIPT and sha(old_client)==OLD_CLIENT,"historic evidence")
    record=configuration(records,programs,code)
    trust=records["service"]
    client=replace_once(old_client,b'TRUST_SHA = "'+en.OWNER.encode()+b'"',
                        b'TRUST_SHA = "'+sha(trust).encode()+b'"')
    caller=replace_once(old_caller,b'pin='+OLD_CLIENT.encode(),b'pin='+sha(client).encode())
    # This is a projection for offline comparison alone. It is not a new
    # migration receipt. Emission requires separately verified live qualification.
    return {"signer_sha256":sha(trust),"configuration_sha256":sha(record),
            "previous_receipt_sha256":sha(old_receipt),"client_sha256":sha(client),
            "launcher_sha256":sha(caller),"record":record,"client":client,"launcher":caller}

def compare_live(expected, receipt, state):
    require(sha(receipt)==expected["configuration_sha256"] and receipt==expected["record"],"live record")
    require(state==dict(schema="TMAR_GIS_LIVE_ROTATION_CHECK_V1",configuration=sha(receipt),
        signer=expected["signer_sha256"],client=expected["client_sha256"],
        launcher=expected["launcher_sha256"],original=en.CONFIG,backup_verified=True,
        installed_isolation=True,installed_possession=True,issuer_checked=True,
        readiness_337=True,rollback_verified=True) and all(type(v) is bool for k,v in state.items()
        if k in {"backup_verified","installed_isolation","installed_possession",
                 "issuer_checked","readiness_337","rollback_verified"}),"incomplete live checks")
