#!/usr/bin/env python3
"""Create and verify a consistent SQLite backup using SQLite's backup API."""
from __future__ import annotations
import argparse
import sqlite3
from pathlib import Path

def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("source", help="Path to the live SQLite database")
    parser.add_argument("destination", help="Path for the backup database")
    args = parser.parse_args()
    source = Path(args.source).expanduser().resolve()
    destination = Path(args.destination).expanduser().resolve()
    if not source.is_file():
        raise SystemExit(f"Database does not exist: {source}")
    destination.parent.mkdir(parents=True, exist_ok=True)
    with sqlite3.connect(source) as src, sqlite3.connect(destination) as dst:
        src.backup(dst)
        result = dst.execute("PRAGMA integrity_check").fetchone()[0]
        if result != "ok":
            raise SystemExit(f"Backup integrity check failed: {result}")
        tables = dst.execute("SELECT COUNT(*) FROM sqlite_master WHERE type='table'").fetchone()[0]
    print(f"Backup verified: {destination}")
    print(f"Integrity: ok | Tables: {tables} | Bytes: {destination.stat().st_size}")

if __name__ == "__main__":
    main()
