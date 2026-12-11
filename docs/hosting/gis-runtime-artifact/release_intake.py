"""Bounded, path-free release request format for the unprivileged publisher.

This is a parser and in-process adapter, not an authenticated network
listener, SSH command, administrative installer or approval authority.
The future authenticated service constructs the publisher separately.
"""
import struct

import artifact_publisher as p
import publication_model as m

MAGIC = b"TMARGIS1"
HEADER = struct.Struct(">8sIQ")
MANIFEST_LIMIT = 4096


def read_exact(stream, size):
    result = bytearray()
    while len(result) < size:
        part = stream.read(min(size-len(result), 1024*1024))
        m.require(type(part) is bytes and part, "truncated request")
        m.require(len(part) <= size-len(result), "invalid stream length")
        result.extend(part)
    return bytes(result)


def encode_request(manifest, payload):
    snapshot = m.candidate_identity(manifest, payload)
    raw = p.encoded(manifest)
    m.require(0 < len(raw) <= MANIFEST_LIMIT, "manifest length")
    return HEADER.pack(MAGIC, len(raw), snapshot.identity.size_bytes) + raw + payload


def parse_request(stream):
    magic, manifest_size, payload_size = HEADER.unpack(read_exact(stream, HEADER.size))
    m.require(magic == MAGIC, "unknown request version")
    m.require(0 < manifest_size <= MANIFEST_LIMIT, "manifest length")
    m.require(0 < payload_size <= m.MAX_BYTES, "payload length")
    try:
        manifest = p.decoded(read_exact(stream, manifest_size))
    except (UnicodeError, ValueError, RecursionError) as exc:
        raise m.Stop("invalid request manifest") from exc
    m.require(type(manifest) is dict and type(manifest.get("size_bytes")) is int and
              manifest["size_bytes"] == payload_size, "framed length mismatch")
    payload = read_exact(stream, payload_size)
    m.require(stream.read(1) == b"", "trailing request bytes")
    m.candidate_identity(manifest, payload)
    return manifest, payload


def submit(authenticated_publisher, stream):
    """The caller must enforce transport authentication and a total deadline.

    This function does not grant authentication based on the frame itself.
    No client fields select directories, privileges, operations or approvals.
    """
    manifest, payload = parse_request(stream)
    return authenticated_publisher.publish(manifest, payload)
