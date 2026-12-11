"""Phase 1 only: immutable Build337, no publishing or privilege management."""
from contextlib import contextmanager
from email.utils import formatdate
from http.server import ThreadingHTTPServer
import hashlib
import math
import os
import socket
import stat
import sys
import threading
from types import MappingProxyType

import publication_model as m
import static_runtime as static

ROOT = "/opt/tmar-gis-static-phase1"
BIND = ("100.99.54.93",8000)
CONNECTIONS=4
BACKLOG=8
NETWORK_SECONDS=45
NOTICE="/data/carto/igm/NOTICE.md"
# Explicit preservation of the existing referenced legal notice, not a docs tree.
static.ASSETS = dict(static.ASSETS, **{NOTICE:("NOTICE.md","text/plain; charset=utf-8")})
FILES = MappingProxyType({
    static.RUNTIME_PATH:("coordinate_converter Claude.html",11557899,"40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960","text/html"),
    "/assets/coverage-tiles.svg":("assets/coverage-tiles.svg",1276,"881f1a0a5b5190428b68dced4869af5af6c2933f300afa3481632a287c2e935e","image/svg+xml"),
    "/assets/measure-distance.svg":("assets/measure-distance.svg",827,"c16fe0ec3dfa190f276bb91e1b35743eda963d569f1ffd887e1cd17c471edd47","image/svg+xml"),
    "/assets/measure-polygon.png":("assets/measure-polygon.png",57884,"0023737969b9bd853684f90ef0398ae60cd1cc42ef0af0cd2c25d4ec02cc8675","image/png"),
    "/assets/waypoint-map.png":("assets/waypoint-map.png",57892,"cb894d71d47392fdfde43177d45994e648fae4555ca3b7b09749bab074021b8d","image/png"),
    NOTICE:("data/carto/igm/NOTICE.md",1246,"5c9842ebd7d64fd88d19a7d54b2d780ffb3f86da53a474a224361b40ec9994f7","text/plain; charset=utf-8"),
})

@contextmanager
def directory(path,owner,parent=None):
    fd=os.open(path,os.O_RDONLY|os.O_DIRECTORY|os.O_NOFOLLOW,dir_fd=parent)
    try:
        s=os.fstat(fd)
        m.require(stat.S_ISDIR(s.st_mode) and s.st_uid==owner and
                  not stat.S_IMODE(s.st_mode)&0o022,"unsafe snapshot directory")
        yield fd
    finally:
        os.close(fd)

def load_entry(parent,parts,owner,expected_size,expected_hash):
    if len(parts)>1:
        with directory(parts[0],owner,parent) as fd:
            return load_entry(fd,parts[1:],owner,expected_size,expected_hash)
    fd=os.open(parts[0],os.O_RDONLY|os.O_NOFOLLOW|os.O_NONBLOCK,dir_fd=parent)
    try:
        a=os.fstat(fd)
        m.require(stat.S_ISREG(a.st_mode) and a.st_uid==owner and a.st_nlink==1
                  and stat.S_IMODE(a.st_mode) in (0o444,0o644)
                  and a.st_size==expected_size,"unsafe snapshot file")
        chunks=[]
        remaining=expected_size
        while remaining:
            chunk=os.read(fd,min(remaining,1024*1024))
            m.require(bool(chunk),"short snapshot")
            chunks.append(chunk)
            remaining-=len(chunk)
        m.require(os.read(fd,1)==b"","snapshot grew")
        b=os.fstat(fd)
        m.require((a.st_dev,a.st_ino,a.st_size,a.st_ctime_ns,a.st_mtime_ns)==
                  (b.st_dev,b.st_ino,b.st_size,b.st_ctime_ns,b.st_mtime_ns),"snapshot changed")
        data=b"".join(chunks)
        m.require(hashlib.sha256(data).hexdigest()==expected_hash,"snapshot SHA256")
        return data,formatdate(a.st_mtime,usegmt=True)
    finally:
        os.close(fd)

class SnapshotFiles:
    def __init__(self,public,owner,parent=None):
        result={}
        with directory(public,owner,parent) as fd:
            for route,(path,size,digest,mime) in FILES.items():
                data,modified=load_entry(fd,path.split("/"),owner,size,digest)
                result[route]=(data,mime,modified)
        self.files=MappingProxyType(result)
    def read(self,route):
        try:
            return self.files[route]
        except KeyError:
            raise FileNotFoundError("path not allowlisted") from None

class BoundedStaticServer(ThreadingHTTPServer):
    daemon_threads=True
    block_on_close=False

    def __init__(self,bind,files,connections=CONNECTIONS,
                 network_seconds=NETWORK_SECONDS):
        m.require(type(connections) is int and 1<=connections<=8,
                  "connection bound")
        m.require(type(network_seconds) in (int,float) and
                  math.isfinite(network_seconds) and 0<network_seconds<=120,
                  "connection deadline")
        self.request_queue_size=BACKLOG
        self.slots=threading.BoundedSemaphore(connections)
        self.network_seconds=network_seconds
        super().__init__(bind,static.handler_for(files,connections))

    def process_request(self,request,address):
        # Admission BEFORE creating a thread, including incomplete headers.
        if not self.slots.acquire(blocking=False):
            self.shutdown_request(request)
            return
        try:
            super().process_request(request,address)
        except BaseException:
            self.slots.release()
            raise

    def process_request_thread(self,request,address):
        def expire():
            try:
                request.shutdown(socket.SHUT_RDWR)
            except OSError:
                pass
        timer=threading.Timer(self.network_seconds,expire)
        timer.daemon=True
        try:
            timer.start()
            super().process_request_thread(request,address)
        finally:
            timer.cancel()
            if timer.ident is not None:
                timer.join()
            self.slots.release()

    def handle_error(self,request,address):
        # No request contents or query strings in errors/logging.
        pass

def main():
    m.require(len(sys.argv)==1 and os.geteuid()!=0,"nonroot fixed static entrypoint")
    # Walk only the dedicated, root-owned, non-writable production path.
    with directory("/",0) as root:
        with directory("opt",0,root) as opt:
            with directory("tmar-gis-static-phase1",0,opt) as app:
                files=SnapshotFiles("public",0,app)
    with BoundedStaticServer(BIND,files) as server:
        server.serve_forever(poll_interval=.25)

if __name__=="__main__":
    main()
