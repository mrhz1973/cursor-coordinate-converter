"""Summarize sample coverage from GPX or a local copy of the iOS trace archive."""

import argparse
from bisect import bisect_left, bisect_right
from contextlib import closing
from datetime import datetime, timedelta, timezone
from pathlib import Path
import sqlite3
import xml.etree.ElementTree as ET


GPX = "{http://www.topografix.com/GPX/1/1}"
UNIX_EPOCH = datetime(1970, 1, 1, tzinfo=timezone.utc)


def instant(value):
    value = datetime.fromisoformat(value.replace("Z", "+00:00"))
    if value.utcoffset() is None:
        raise ValueError("Specifica il fuso orario, per esempio +03:00 o Z.")
    return value.astimezone(timezone.utc)


def timestamps(paths):
    times = []
    for index, path in enumerate(paths, 1):
        try:
            root = ET.parse(path).getroot()
            tracks = root.findall(f"{GPX}trk")
            if root.tag != f"{GPX}gpx" or len(tracks) != 1:
                raise ValueError("Serve un GPX 1.1 con una sola traccia.")
            points = tracks[0].findall(f"{GPX}trkseg/{GPX}trkpt")
            if not points:
                raise ValueError("Il GPX non contiene punti.")
            for point in points:
                stamp = instant(point.findtext(f"{GPX}time") or "")
                if times and stamp <= times[-1]:
                    raise ValueError("Gli orari devono crescere. Controlla l’ordine delle parti.")
                times.append(stamp)
        except (ET.ParseError, OSError, ValueError, OverflowError) as exc:
            # Keep file names, raw timestamps and XML values out of the report.
            raise ValueError(f"Parte {index}: file illeggibile oppure orari mancanti o fuori ordine.") from exc
    return times


def journal_timestamps(path, track_id):
    """Read only sample times from one saved track in a complete backup."""
    try:
        path = path.resolve(strict=True)
        if any(path.with_name(path.name + suffix).exists() for suffix in ("-wal", "-shm", "-journal")):
            raise ValueError("Serve una copia SQLite consolidata, senza file ausiliari.")
        with closing(sqlite3.connect(path.as_uri() + "?mode=ro&immutable=1", uri=True)) as db:
            track = db.execute("SELECT n FROM tracks WHERE id=? AND saved=1", (track_id,)).fetchone()
            if track is None:
                raise ValueError("La traccia indicata non compare fra quelle salvate.")
            times = [
                UNIX_EPOCH + timedelta(milliseconds=stamp)
                for (stamp,) in db.execute("SELECT ts FROM points WHERE track=? ORDER BY ts", (track_id,))
            ]
            if not times or len(times) != track[0] or any(a >= b for a, b in zip(times, times[1:])):
                raise ValueError("Il numero o l’ordine dei campioni della traccia è incoerente.")
        return times
    except (sqlite3.Error, OSError, OverflowError, TypeError) as exc:
        raise ValueError("Copia SQLite illeggibile oppure orari dei campioni non validi.") from exc


def coverage(times, start, end):
    # Exclude the transitions. Only points strictly inside the observed window
    # can demonstrate that a sample belongs to that phase of the test.
    inside = times[bisect_right(times, start):bisect_left(times, end)]
    boundaries = [start, *inside, end]
    longest = max(b - a for a, b in zip(boundaries, boundaries[1:]))
    return {
        "points": len(inside),
        "longest_seconds": longest.total_seconds(),
        "bracketed": times[0] <= start and times[-1] >= end,
    }


def main():
    parser = argparse.ArgumentParser(description="Misura gli intervalli fra campioni di una traccia salvata.")
    parser.add_argument("file", type=Path, nargs="*", help="Parti GPX di una stessa traccia, nell’ordine di esportazione.")
    parser.add_argument("--archivio", type=Path, help="Copia locale consolidata di tracce.sqlite.")
    parser.add_argument("--traccia", type=int, help="Numero della traccia salvata mostrato dall’app.")
    parser.add_argument("--finestra", action="append", nargs=3, metavar=("FASE", "INIZIO", "FINE"), required=True)
    args = parser.parse_args()
    if args.archivio is None:
        if not args.file or args.traccia is not None:
            parser.error("Indica un GPX oppure una copia SQLite con --archivio e --traccia.")
    elif args.file or args.traccia is None or not 0 < args.traccia <= 2**63 - 1:
        parser.error("Indica --archivio e un numero di traccia valido, senza file GPX.")
    try:
        windows = [(label, instant(start), instant(end)) for label, start, end in args.finestra]
    except (ValueError, OverflowError):
        parser.error("Usa orari ISO 8601 con data e fuso orario esplicito.")
    if any(start >= end for _, start, end in windows):
        parser.error("La fine di ogni finestra deve seguire l’inizio.")
    try:
        if args.archivio is not None:
            times = journal_timestamps(args.archivio, args.traccia)
        else:
            times = timestamps(args.file)
    except ValueError as exc:
        parser.error(str(exc))
    for label, start, end in windows:
        result = coverage(times, start, end)
        print(f"{label} — {result['points']} punti interni. "
              f"Intervallo massimo senza campioni nella finestra {result['longest_seconds']:.3f} s.")
        if not result["bracketed"]:
            print("La traccia non copre entrambi i margini della finestra. Controlla gli orari.")


if __name__ == "__main__":
    main()
