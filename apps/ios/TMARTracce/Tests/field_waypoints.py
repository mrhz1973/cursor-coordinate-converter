"""Check GPS and R/B waypoint creation times in a copied iPhone WebKit archive."""

import argparse
from contextlib import closing
from datetime import datetime, timedelta
import json
from pathlib import Path
from shutil import copyfile
import sqlite3
from tempfile import TemporaryDirectory

from field_gpx import instant, UNIX_EPOCH


STORAGE_KEY = "coordconv_v2"
SOURCES = {"gps": "ios-gps", "rb": "ios-gps-rb"}


def read_store(path):
    try:
        path = path.resolve(strict=True)
        with TemporaryDirectory(prefix="tmar-waypoint-check-") as temporary:
            copy = Path(temporary) / "localstorage.sqlite3"
            copyfile(path, copy)
            # SQLite replays any committed WAL pages on the scratch copy.
            # The shared-memory index can be recreated and need not be copied.
            for suffix in ("-wal", "-journal"):
                sidecar = path.with_name(path.name + suffix)
                if sidecar.exists():
                    copyfile(sidecar, copy.with_name(copy.name + suffix))
            with closing(sqlite3.connect(copy.as_uri() + "?mode=ro", uri=True)) as db:
                row = db.execute("SELECT value FROM ItemTable WHERE key=?", (STORAGE_KEY,)).fetchone()
    except (OSError, sqlite3.Error) as exc:
        raise ValueError("Copia LocalStorage WebKit illeggibile.") from exc
    if row is None:
        raise ValueError("Archivio GIS assente nella copia LocalStorage.")
    return row[0]


def decode_waypoints(value):
    if isinstance(value, bytes):
        # WebKit can store UTF-16LE BLOBs. Also accept JSON text or UTF-8 bytes.
        for encoding in ("utf-16-le", "utf-8-sig"):
            try:
                payload = json.loads(value.decode(encoding))
                break
            except (UnicodeError, ValueError):
                continue
        else:
            raise ValueError("Archivio GIS non decodificabile.")
    else:
        try:
            payload = json.loads(value)
        except (TypeError, ValueError) as exc:
            raise ValueError("Archivio GIS non decodificabile.") from exc
    if not isinstance(payload, dict) or not isinstance(payload.get("mapWaypoints"), list):
        raise ValueError("Elenco waypoint assente o non valido nell’archivio GIS.")
    return payload["mapWaypoints"]


def waypoint_times(path):
    result = {kind: [] for kind in SOURCES.values()}
    for entry in decode_waypoints(read_store(path)):
        meta = entry.get("meta") if isinstance(entry, dict) else None
        source = meta.get("from") if isinstance(meta, dict) else None
        if not isinstance(source, str) or source not in result:
            continue
        stamp = entry.get("createdAt")
        try:
            if type(stamp) is not int or stamp < 0:
                raise ValueError
            result[source].append(UNIX_EPOCH + timedelta(milliseconds=stamp))
        except (ValueError, OverflowError) as exc:
            raise ValueError("Data di creazione mancante o non valida per un waypoint iPhone.") from exc
    return {source: sorted(stamps) for source, stamps in result.items()}


def main():
    parser = argparse.ArgumentParser(description="Verifica i waypoint iPhone senza mostrare nomi o coordinate.")
    parser.add_argument("file", type=Path, help="Copia privata di localstorage.sqlite3, con il suo WAL se presente.")
    parser.add_argument("--finestra", action="append", nargs=3, metavar=("GPS_O_RB", "INIZIO", "FINE"), required=True)
    args = parser.parse_args()
    try:
        windows = []
        for kind, start, end in args.finestra:
            if kind not in SOURCES:
                raise ValueError("Usa gps o rb come tipo della finestra.")
            lower, upper = instant(start), instant(end)
            if lower >= upper:
                raise ValueError("La fine di ogni finestra deve seguire l’inizio.")
            display_zone = datetime.fromisoformat(start.replace("Z", "+00:00")).tzinfo
            windows.append((kind, lower, upper, display_zone))
        times = waypoint_times(args.file)
    except (ValueError, OverflowError) as exc:
        parser.error(str(exc))

    for kind, lower, upper, zone in windows:
        matches = [stamp for stamp in times[SOURCES[kind]] if lower <= stamp <= upper]
        print(f"{'GPS' if kind == 'gps' else 'R/B'} — {len(matches)} waypoint nella finestra.")
        for stamp in matches:
            print("  " + stamp.astimezone(zone).isoformat(timespec="milliseconds"))


if __name__ == "__main__":
    main()
