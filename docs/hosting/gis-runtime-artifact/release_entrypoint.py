"""Linux GIS-only authenticated Unix-stream entrypoint candidate.

No TCP listener, SSH configuration change, shell, sudo, installer, or
request-selected operation. Production service/activation is not installed.
The existing ordinary SSH account may use the fixed relay after qualification.
"""
from contextlib import contextmanager
import math
import os
import select
import signal
import socket
import stat
import struct
import subprocess
import sys
import time

import artifact_publisher as p
import endpoint_readiness as readiness
import git_authority
import publication_model as m
import release_config as c
import release_authority as durable_authority
import release_intake as intake

PEER = struct.Struct("3i")
MAX_FRAME = intake.HEADER.size + intake.MANIFEST_LIMIT + m.MAX_BYTES
MAX_REPLY = 64
RECEIVE_SECONDS = 120
TRANSACTION_SECONDS = 240
REPLY_SECONDS = 5
RELAY_WAIT_SECONDS = TRANSACTION_SECONDS + REPLY_SECONDS + 15
SUCCESS = b"TECHNICAL_RELEASE_VERIFIED\n"
STOP = b"STOP_REVIEW\n"
DENIED = b"DENIED\n"
REJECTED = b"REJECTED\n"
OUTCOMES = frozenset({SUCCESS, STOP, DENIED, REJECTED,
                    b"ROLLED_BACK_VERIFIED\n", b"BASELINE_RETAINED_VERIFIED\n"})


def deadline(seconds):
    m.require(type(seconds) in (int,float) and math.isfinite(seconds) and
              0 < seconds <= 600,"invalid deadline")
    return time.monotonic()+seconds


def remaining(end):
    left=end-time.monotonic()
    if left<=0:
        raise TimeoutError("total deadline exceeded")
    return left


def peer_uid(conn):
    m.require(conn.family==socket.AF_UNIX and hasattr(socket,"SO_PEERCRED"),
              "Linux Unix peer credentials required")
    raw=conn.getsockopt(socket.SOL_SOCKET,socket.SO_PEERCRED,PEER.size)
    pid,uid,gid=PEER.unpack(raw)
    m.require(pid>0 and uid>=0 and gid>=0,"invalid kernel peer")
    return uid


class DeadlineStream:
    def __init__(self,conn,end):
        self.conn=conn
        self.end=end

    def read(self,size):
        m.require(type(size) is int and 0<size<=1024*1024,
                  "bounded stream read")
        self.conn.settimeout(remaining(self.end))
        return self.conn.recv(size)


@contextmanager
def transaction_limit(seconds):
    """A main-thread deadline; not a guarantee against uninterruptible I/O."""
    m.require(signal.getitimer(signal.ITIMER_REAL)==(0.0,0.0),
              "transaction timer already in use")
    old=signal.getsignal(signal.SIGALRM)
    def timeout(_sig,_frame):
        raise TimeoutError("transaction deadline; inspect journal")
    end=deadline(seconds)
    signal.signal(signal.SIGALRM,timeout)
    try:
        signal.setitimer(signal.ITIMER_REAL,remaining(end))
        yield
    finally:
        signal.setitimer(signal.ITIMER_REAL,0)
        signal.signal(signal.SIGALRM,old)


def reply(conn,data,seconds=REPLY_SECONDS):
    m.require(data in OUTCOMES,"unknown response token")
    conn.settimeout(remaining(deadline(seconds)))
    conn.sendall(data)


def reject(conn,data):
    try:
        reply(conn,data)
    except (OSError,TimeoutError):
        pass


class TransactionLatch:
    """Durable private interlock; service/socket reactivation cannot rearm it."""
    NAME = "entrypoint-inflight"
    RECORD = b"TMAR_GIS_ENTRYPOINT_REVIEW_REQUIRED_V1\n"

    def __init__(self,fd):
        self.fd=fd
        self.uid=os.geteuid()
        d=os.fstat(fd)
        m.require(self.uid>0 and stat.S_ISDIR(d.st_mode) and
                  d.st_uid==self.uid and stat.S_IMODE(d.st_mode)==0o700,
                  "private latch directory")

    def exists(self,name):
        m.require(name in (self.NAME,p.JOURNAL),"fixed interlock names")
        try:
            os.stat(name,dir_fd=self.fd,follow_symlinks=False)
            return True
        except FileNotFoundError:
            return False

    def idle(self):
        m.require(not self.exists(self.NAME) and not self.exists(p.JOURNAL),
                  "pending transaction or review latch; local intervention required")

    def arm(self):
        self.idle()
        f=os.open(self.NAME,os.O_WRONLY|os.O_CREAT|os.O_EXCL|os.O_NOFOLLOW,
                  0o600,dir_fd=self.fd)
        with os.fdopen(f,"wb") as out:
            out.write(self.RECORD)
            out.flush()
            os.fsync(out.fileno())
        os.fsync(self.fd)

    def verify(self):
        f=os.open(self.NAME,os.O_RDONLY|os.O_NOFOLLOW|os.O_NONBLOCK,dir_fd=self.fd)
        with os.fdopen(f,"rb") as src:
            s=os.fstat(src.fileno())
            m.require(stat.S_ISREG(s.st_mode) and s.st_uid==self.uid and
                      s.st_nlink==1 and stat.S_IMODE(s.st_mode)==0o600 and
                      s.st_size==len(self.RECORD) and
                      src.read(len(self.RECORD)+1)==self.RECORD,
                      "unexpected interlock record")

    def finish(self):
        self.verify()
        m.require(not self.exists(p.JOURNAL),"journal still pending")
        os.unlink(self.NAME,dir_fd=self.fd)
        os.fsync(self.fd)


def handle(conn,publisher,allowed_uid,latch,receive_seconds=RECEIVE_SECONDS,
           transaction_seconds=TRANSACTION_SECONDS):
    """Exactly one request on one accepted stream; caller closes it."""
    m.require(type(allowed_uid) is int and allowed_uid>0,
              "non-root proposer UID")
    try:
        if peer_uid(conn)!=allowed_uid:
            reject(conn,DENIED)
            return "DENIED"
        manifest,content=intake.parse_request(
            DeadlineStream(conn,deadline(receive_seconds)))
    except (ValueError,TypeError,UnicodeError,OSError,RecursionError):
        reject(conn,REJECTED)
        return "REJECTED"
    try:
        latch.arm()
        with transaction_limit(transaction_seconds):
            result=publisher.publish(manifest,content)
        m.require(result in ("TECHNICAL_RELEASE_VERIFIED","ROLLED_BACK_VERIFIED",
                             "BASELINE_RETAINED_VERIFIED"),
                  "unrecognized transaction outcome")
    except Exception as exc:
        reject(conn,STOP)
        raise m.Stop("publication stopped; inspect journal before rearm") from exc
    try:
        reply(conn,(result+"\n").encode("ascii"))
    except OSError as exc:
        raise m.Stop("outcome not delivered; inspect state, do not retry") from exc
    if result!="TECHNICAL_RELEASE_VERIFIED":
        raise m.Stop("rollback outcome; manual rearm required")
    latch.finish()
    return result


def serve(listener,publisher,allowed_uid,latch):
    # A socket-activated service can be started again by the next connection.
    # Never accept traffic or automatically recover/rearm a latched transaction.
    latch.idle()
    # Single synchronous consumer. Backlog/permissions are provisioned by
    # the socket unit, not chosen by the proposer.
    while True:
        conn,_=listener.accept()
        with conn:
            handle(conn,publisher,allowed_uid,latch)


def socket_identity():
    """Root-controlled filesystem endpoint; no path supplied by the caller."""
    m.require(c.SOCKET==c.RUN+"/submit.sock","fixed socket path")
    with c.protected_directory(c.RUN,0,(0o755,0o750)) as fd:
        s=os.stat("submit.sock",dir_fd=fd,follow_symlinks=False)
        m.require(stat.S_ISSOCK(s.st_mode) and s.st_uid==0 and
                  stat.S_IMODE(s.st_mode)==0o660,"socket metadata")
        return (s.st_dev,s.st_ino,s.st_uid,s.st_gid,s.st_mode,s.st_ctime_ns)


def connect_relay(conn):
    """Authenticate the systemd-created listener, not a request-supplied peer.

    SO_PEERCRED on the connecting side records the credentials of the
    listener. Root-owned systemd activation is a required production gate.
    """
    prior=socket_identity()
    conn.settimeout(5)
    conn.connect(c.SOCKET)
    m.require(peer_uid(conn)==0,"listener must be root-controlled activation")
    m.require(socket_identity()==prior,"socket changed during connection")


def activated_socket():
    m.require(os.environ.get("LISTEN_PID")==str(os.getpid()) and
              os.environ.get("LISTEN_FDS")=="1",
              "exactly one service-activated socket required")
    for key in ("LISTEN_PID","LISTEN_FDS","LISTEN_FDNAMES"):
        os.environ.pop(key,None)
    listener=socket.socket(fileno=3)
    try:
        m.require(listener.family==socket.AF_UNIX and
                  listener.getsockopt(socket.SOL_SOCKET,socket.SO_TYPE)==socket.SOCK_STREAM and
                  listener.getsockopt(socket.SOL_SOCKET,socket.SO_ACCEPTCONN)==1 and
                  listener.getsockname()==c.SOCKET,"wrong activated socket")
        socket_identity()
        return listener
    except BaseException:
        listener.close()
        raise


def configured_publisher(roles):
    m.require(os.geteuid()==roles.publisher_uid,"publisher UID required")
    c.configure_git_environment()
    with c.protected_directory(c.SOURCE,roles.issuer_uid,(0o755,)):
        pass
    with c.protected_directory(c.STATE,roles.publisher_uid):
        pass
    observer=git_authority.GitAuthority(c.SOURCE)
    reader=durable_authority.BoundApprovalReader(
        p.ProtectedApprovalReader(c.APPROVALS,roles.issuer_uid),observer.fresh_main)
    return p.Publisher(c.STATE,observer,readiness.EndpointReadiness(),reader)


def publisher_main():
    roles=c.load_config()
    publisher=configured_publisher(roles)
    with c.protected_directory(c.STATE+"/private",roles.publisher_uid,(0o700,)) as fd:
        with activated_socket() as listener:
            serve(listener,publisher,roles.proposer_uid,TransactionLatch(fd))


def recovery_quiescence():
    """Read-only fixed systemd checks; never stop/start services here.

    The administrator must already have established exclusive maintenance
    control. A pending job, unknown state or remaining socket fails closed.
    The private transaction latch remains the additional activation interlock.
    """
    common=("LoadState","ActiveState","SubState","ControlPID","Job")
    for unit,fields in (
        ("tmar-gis-artifact-publisher.socket",common),
        ("tmar-gis-artifact-publisher.service",common+("MainPID",)),
    ):
        result=subprocess.run(
            ["/usr/bin/systemctl","show","--all","--no-pager",
             *("--property="+field for field in fields),unit],
            stdin=subprocess.DEVNULL,stdout=subprocess.PIPE,
            stderr=subprocess.DEVNULL,check=False,timeout=5,
        )
        m.require(result.returncode==0,"maintenance state unavailable")
        rows={}
        for line in result.stdout.decode("utf-8").splitlines():
            key,sep,value=line.partition("=")
            m.require(sep and key in fields and key not in rows,
                      "unexpected maintenance state")
            rows[key]=value
        m.require(set(rows)==set(fields) and rows["LoadState"]=="loaded" and
                  rows["ActiveState"] in ("inactive","failed") and
                  rows["SubState"] in ("dead","failed") and
                  rows["ControlPID"]=="0" and rows["Job"] in ("","0") and
                  rows.get("MainPID","0")=="0",
                  "publisher and socket not quiescent")
    try:
        os.lstat(c.SOCKET)
    except FileNotFoundError:
        return
    raise m.Stop("publication socket still present")


def recover_main():
    # Only a qualified local publisher service identity can invoke this.
    # Operator must stop the GIS socket/consumer before explicit recovery.
    # Never remove the review latch here; rearm is an independent gate.
    roles=c.load_config()
    publisher=configured_publisher(roles)
    with c.protected_directory(c.STATE+"/private",roles.publisher_uid,(0o700,)) as fd:
        latch=TransactionLatch(fd)
        latch.verify()
        recovery_quiescence()
        with transaction_limit(TRANSACTION_SECONDS):
            print(publisher.recover())


def relay_stream(conn,stdin_fd,send_seconds=RECEIVE_SECONDS,
                 wait_seconds=RELAY_WAIT_SECONDS):
    """Transport bytes only; receiver independently validates the full frame."""
    end=deadline(send_seconds)
    sent=0
    while True:
        ready,_,_=select.select([stdin_fd],[],[],remaining(end))
        if not ready:
            raise TimeoutError("stdin deadline")
        data=os.read(stdin_fd,min(65536,MAX_FRAME-sent+1))
        if not data:
            break
        sent+=len(data)
        m.require(sent<=MAX_FRAME,"frame too large")
        conn.settimeout(remaining(end))
        conn.sendall(data)
    conn.shutdown(socket.SHUT_WR)
    out=bytearray()
    stream=DeadlineStream(conn,deadline(wait_seconds))
    while True:
        part=stream.read(MAX_REPLY-len(out)+1)
        if not part:
            break
        out.extend(part)
        m.require(len(out)<=MAX_REPLY,"oversized response")
    result=bytes(out)
    m.require(result in OUTCOMES,"missing or invalid response; outcome unknown")
    return result


def relay_main():
    roles=c.load_config()
    m.require(os.geteuid()==roles.proposer_uid,"proposer UID required")
    with socket.socket(socket.AF_UNIX,socket.SOCK_STREAM) as conn:
        connect_relay(conn)
        response=relay_stream(conn,sys.stdin.fileno())
    sys.stdout.buffer.write(response)
    sys.stdout.buffer.flush()
    return 0 if response==SUCCESS else 2


def main():
    # Separate fixed entrypoint names, not arbitrary operations from stdin.
    m.require(len(sys.argv)==2 and sys.argv[1] in ("publisher","relay","recover"),
              "fixed entrypoint role required")
    if sys.argv[1]=="publisher":
        publisher_main()
        return 0
    if sys.argv[1]=="recover":
        recover_main()
        return 0
    try:
        return relay_main()
    except Exception:
        sys.stderr.write("OUTCOME_UNKNOWN_OR_REJECTED: verify state; no automatic retry\n")
        return 2


if __name__=="__main__":
    sys.exit(main())
