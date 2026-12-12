"""Offline experiment only. No listener, external request or service integration.

Model one uncompressed HTTP body between the private Python gateway and its
consumer. New policy only for a verified successful static GIS HTML response.
The fixture compares a total sendall timeout with bounded forward progress.
"""
from concurrent.futures import ThreadPoolExecutor
from contextlib import closing
import hashlib
import json
import socket
import subprocess
import time

PINS = {
    337: ("02b5a7b80305057300b66047eaa940a59127281e",
          "40e2c85f9f287a2780a22fd2064c103173b9f005d903ed12c2b6c055f64a3960"),
    342: ("fdf93c76bbeaf5985129b2d7b700e3cc34a910e4",
          "1b32bba39dad5ab5a1b25bda4076c0a14c845d417edaca6dbc71128f065f2be9"),
}
IDLE = 5.0
LIMIT = 60.0
RATE = 1280 * 1024


def sha(payload):
    return hashlib.sha256(payload).hexdigest()


def fixture(build):
    ref, digest = PINS[build]
    data = subprocess.check_output([
        "git", "--no-lazy-fetch", "show", ref + ":coordinate_converter Claude.html"])
    if sha(data) != digest:
        raise ValueError("unexpected fixture")
    return data


def eligible(method, path, status, media):
    return (method == "GET" and path == "/gis" and status == 200
            and media.split(";", 1)[0].strip().lower() == "text/html")


def bounded(writer, payload, limit=LIMIT):
    # A single slow but progressing send does not exhaust the idle budget.
    # Do not reset the total budget, retry an already sent prefix, or copy the body.
    before = writer.gettimeout()
    end = time.monotonic() + limit
    pending = memoryview(payload)
    try:
        while pending:
            remaining = end - time.monotonic()
            if remaining <= 0:
                raise TimeoutError("elapsed")
            writer.settimeout(min(IDLE, remaining))
            try:
                sent = writer.send(pending[:65536])
            except TimeoutError as error:
                reason = "elapsed" if time.monotonic() >= end else "idle"
                raise TimeoutError(reason) from error
            if sent <= 0:
                raise ConnectionError("no progress")
            pending = pending[sent:]
    finally:
        writer.settimeout(before)


def exercise(data, policy, *, limit=LIMIT, stall=False):
    def send(writer):
        writer.settimeout(IDLE)
        start = time.monotonic()
        try:
            if policy == "single":
                writer.sendall(data)
            else:
                bounded(writer, data, limit)
            outcome = "full"
        except TimeoutError as error:
            outcome = "write_timeout" if policy == "single" else str(error)
        finally:
            writer.shutdown(socket.SHUT_WR)
        return outcome, time.monotonic() - start, writer.gettimeout()

    left, right = socket.socketpair()
    with closing(left), closing(right), ThreadPoolExecutor(max_workers=1) as pool:
        left.setsockopt(socket.SOL_SOCKET, socket.SO_SNDBUF, 65536)
        right.setsockopt(socket.SOL_SOCKET, socket.SO_RCVBUF, 65536)
        right.settimeout(IDLE + 3)
        before = time.monotonic()
        future = pool.submit(send, left)
        if stall:
            future.result(timeout=IDLE + 3)
        count = 0
        digest = hashlib.sha256()
        while True:
            chunk = right.recv(32768)
            if not chunk:
                break
            digest.update(chunk)
            count += len(chunk)
            if not stall:
                time.sleep(max(0, before + count / RATE - time.monotonic()))
        outcome, duration, restored = future.result(timeout=2)
        return dict(policy=policy, idle=IDLE, total=limit if policy != "single" else IDLE,
                    stall=stall, seconds=round(duration, 3), outcome=outcome,
                    bytes=count, sha256=digest.hexdigest(), restored=restored == IDLE,
                    exact=count == len(data) and digest.hexdigest() == sha(data))


def main():
    if not __debug__:
        raise RuntimeError("assertions required")
    good = ("GET", "/gis", 200, "text/html; charset=utf-8")
    assert eligible(*good)
    for n, wrong in [(0, "HEAD"), (0, "POST"), (1, "/gis/"), (1, "/api"),
                     (2, 404), (2, 206), (3, "application/json")]:
        fields = list(good)
        fields[n] = wrong
        assert not eligible(*fields)
    source = fixture(337)
    results = []
    for build, body, policy, expected, options in (
        (337, source, "single", "write_timeout", {}),
        (337, source, "progress", "full", {}),
        (342, fixture(342), "progress", "full", {}),
        (337, source, "progress", "idle", {"stall": True}),
        (337, source, "progress", "elapsed", {"limit": 0.7}),
    ):
        item = exercise(body, policy, **options)
        results.append(dict(build=build, **item))
        assert item["outcome"] == expected and item["restored"], item
        assert item["exact"] == (expected == "full"), item
        if expected == "full":
            assert IDLE < item["seconds"] < LIMIT, item
        else:
            assert 0 < item["bytes"] < len(body), item
            assert abs(item["seconds"] - (options.get("limit") or IDLE)) < 1.5, item
    print(json.dumps(dict(scope="local socket pair, uncompressed body, no live gateway",
                          status="PASS_SCOPED", negative_routes=7,
                          read_rate=RATE, cases=results)))


if __name__ == "__main__":
    main()
