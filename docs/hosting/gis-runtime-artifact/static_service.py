"""GIS-only static service candidate. Fixed existing bind, no installation.

The bounded server is also usable with an ephemeral loopback test bind.
Production construction verifies the separately provisioned role and layout.
"""
import math
import os
import socket
import sys
import threading
from http.server import ThreadingHTTPServer

import publication_model as m
import release_config as c
import static_runtime as static

BIND=("100.99.54.93",8000)
CONNECTIONS=4
BACKLOG=8
NETWORK_SECONDS=45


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
    m.require(len(sys.argv)==1,"no static-service request arguments")
    roles=c.load_config()
    m.require(os.geteuid()==roles.static_uid,"static service UID required")
    public=c.STATE+"/public"
    with c.protected_directory(public,roles.publisher_uid,(0o755,)):
        pass
    files=static.StaticFiles(public,roles.publisher_uid)
    try:
        with BoundedStaticServer(BIND,files) as server:
            server.serve_forever(poll_interval=.25)
    finally:
        files.close()


if __name__=="__main__":
    main()
