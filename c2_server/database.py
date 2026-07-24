import os
import sqlite3
import time

from .config import DB_PATH


def get_db_connection():
    conn = sqlite3.connect(DB_PATH, timeout=30.0)
    conn.execute('PRAGMA busy_timeout = 30000')
    return conn


def cleanup_db_files():
    for filename in [DB_PATH, f'{DB_PATH}-journal', f'{DB_PATH}-wal', f'{DB_PATH}-shm']:
        if os.path.exists(filename):
            try:
                os.remove(filename)
            except OSError:
                pass


def init_db():
    for attempt in range(5):
        try:
            conn = get_db_connection()
            cursor = conn.cursor()
            cursor.execute('''
                CREATE TABLE IF NOT EXISTS machines (
                    id TEXT PRIMARY KEY,
                    hostname TEXT,
                    adresse_mac TEXT,
                    ip_address TEXT,
                    os_version TEXT,
                    architecture TEXT,
                    derniere_connexion REAL,
                    statut TEXT DEFAULT 'INACTIF'
                )
            ''')
            cursor.execute('''
                CREATE TABLE IF NOT EXISTS journaux_clavier (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    machine_id TEXT,
                    horodatage REAL,
                    fenetre TEXT,
                    touches TEXT,
                    FOREIGN KEY(machine_id) REFERENCES machines(id)
                )
            ''')
            cursor.execute('''
                CREATE TABLE IF NOT EXISTS command_results (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    machine_id TEXT,
                    task_id TEXT,
                    commande TEXT,
                    resultat TEXT,
                    horodatage REAL,
                    FOREIGN KEY(machine_id) REFERENCES machines(id)
                )
            ''')
            conn.commit()
            conn.close()
            return
        except sqlite3.OperationalError as exc:
            if 'locked' not in str(exc).lower():
                raise
            cleanup_db_files()
            time.sleep(1)
    raise RuntimeError('Unable to initialize database: database is locked')
