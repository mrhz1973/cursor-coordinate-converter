"""Validate frozen copies of iPhone GIS data before and after an in-place update."""

import argparse
from contextlib import closing
from filecmp import cmp
from pathlib import Path
import sqlite3

from field_waypoints import decode_waypoints, read_store


FOLDERS = ("TMAR", "WebKit", "Preferences")


def inventory(root):
    files = {}
    for folder in FOLDERS:
        directory = root / folder
        if not directory.is_dir() or directory.is_symlink():
            raise ValueError(f"{folder}: cartella della copia assente o non valida.")
        entries = list(directory.rglob("*"))
        if any(entry.is_symlink() or not (entry.is_file() or entry.is_dir()) for entry in entries):
            raise ValueError(f"{folder}: la copia contiene una voce diversa da un file o una directory.")
        files[folder] = {entry.relative_to(directory) for entry in entries if entry.is_file()}
        if not files[folder]:
            raise ValueError(f"{folder}: cartella della copia vuota.")
    return files


def verify_backup(root, files):
    db = root / "TMAR/tracce.sqlite"
    if Path(db.name) not in files["TMAR"]:
        raise ValueError("TMAR: registro tracce assente.")
    if any(Path(db.name + suffix) in files["TMAR"] for suffix in ("-wal", "-shm", "-journal")):
        raise ValueError("TMAR: serve una copia consolidata del registro tracce.")
    try:
        with closing(sqlite3.connect(db.as_uri() + "?mode=ro&immutable=1", uri=True)) as conn:
            if conn.execute("PRAGMA integrity_check").fetchall() != [("ok",)]:
                raise ValueError("TMAR: controllo di integrità del registro fallito.")
            count_mismatch = conn.execute("""
                SELECT 1 FROM tracks
                WHERE n != (SELECT count(*) FROM points WHERE points.track = tracks.id)
                LIMIT 1
                """).fetchone()
            if count_mismatch or conn.execute("PRAGMA foreign_key_check").fetchone():
                raise ValueError("TMAR: inconsistenza tra tracce e punti.")
    except sqlite3.Error as exc:
        raise ValueError("TMAR: registro tracce illeggibile.") from exc

    stores = [
        root / "WebKit" / path for path in files["WebKit"]
        if path.name == "localstorage.sqlite3" and "LocalStorage" in path.parts
    ]
    if len(stores) != 1:
        raise ValueError("WebKit: serve un solo archivio LocalStorage della vista GIS.")
    decode_waypoints(read_store(stores[0]))


def verify_same(before, before_files, after, after_files):
    for folder in FOLDERS:
        if before_files[folder] != after_files[folder]:
            raise ValueError(f"{folder}: elenco dei file diverso dopo l’aggiornamento.")
        for file in before_files[folder]:
            if not cmp(before / folder / file, after / folder / file, shallow=False):
                raise ValueError(f"{folder}: il contenuto della copia differisce dopo l’aggiornamento.")


def main():
    parser = argparse.ArgumentParser(description="Verifica le copie locali dei dati di un aggiornamento GIS per iPhone.")
    parser.add_argument("prima", type=Path, help="Cartella della copia acquisita prima dell’installazione.")
    parser.add_argument("dopo", type=Path, nargs="?", help="Cartella distinta della copia successiva all’installazione.")
    args = parser.parse_args()
    try:
        before = args.prima.resolve(strict=True)
        after = args.dopo.resolve(strict=True) if args.dopo else None
        if after == before:
            raise ValueError("Servono due copie distinte per il confronto.")
        before_files = inventory(before)
        verify_backup(before, before_files)
        if after is not None:
            after_files = inventory(after)
            verify_same(before, before_files, after, after_files)
    except ValueError as exc:
        parser.error(str(exc))
    except OSError:
        parser.error("Impossibile leggere una delle copie locali.")

    print("Copia prima dell’installazione valida. Registro SQLite e archivio waypoint leggibili.")
    if after is not None:
        print("Tracce, dati WebKit e preferenze identici byte per byte.")


if __name__ == "__main__":
    main()
