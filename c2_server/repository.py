import sqlite3
import time

from .database import get_db_connection


def _row_to_dict(row):
    return {
        'id': row[0],
        'hostname': row[1],
        'adresse_mac': row[2],
        'ip_address': row[3] or '',
        'os_version': row[4],
        'architecture': row[5],
        'derniere_connexion': row[6],
        'statut': row[7],
    }


def upsert_machine(agent_id, hostname, mac, os_ver, arch, ip_address=''):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('''
        INSERT INTO machines (id, hostname, adresse_mac, ip_address, os_version, architecture, derniere_connexion, statut)
        VALUES (?, ?, ?, ?, ?, ?, ?, 'ACTIVE')
        ON CONFLICT(id) DO UPDATE SET
            hostname = excluded.hostname,
            adresse_mac = excluded.adresse_mac,
            ip_address = excluded.ip_address,
            os_version = excluded.os_version,
            architecture = excluded.architecture,
            derniere_connexion = excluded.derniere_connexion,
            statut = 'ACTIVE'
    ''', (agent_id, hostname, mac, ip_address, os_ver, arch, time.time()))
    conn.commit()
    conn.close()


def fetch_all_machines():
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('SELECT id, hostname, adresse_mac, ip_address, os_version, architecture, derniere_connexion, statut FROM machines')
    rows = cursor.fetchall()
    conn.close()
    return [_row_to_dict(row) for row in rows]


def fetch_machine(agent_id):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('SELECT id, hostname, adresse_mac, ip_address, os_version, architecture, derniere_connexion, statut FROM machines WHERE id = ?', (agent_id,))
    row = cursor.fetchone()
    conn.close()
    return _row_to_dict(row) if row else None


def update_idle_machines(threshold):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('''
        UPDATE machines
        SET statut = 'INACTIF'
        WHERE derniere_connexion < ? AND statut = 'ACTIVE'
    ''', (threshold,))
    conn.commit()
    conn.close()


def insert_keylog(agent_id, fenetre, touche):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('''
        INSERT INTO journaux_clavier (machine_id, horodatage, fenetre, touches)
        VALUES (?, ?, ?, ?)
    ''', (agent_id, time.time(), fenetre, touche))
    conn.commit()
    conn.close()


def insert_command_result(agent_id, task_id, commande, output):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('''
        INSERT INTO command_results (machine_id, task_id, commande, resultat, horodatage)
        VALUES (?, ?, ?, ?, ?)
    ''', (agent_id, task_id, commande, output, time.time()))
    conn.commit()
    conn.close()


def fetch_command_results(agent_id):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('''
        SELECT id, machine_id, task_id, commande, resultat, horodatage
        FROM command_results
        WHERE machine_id = ?
        ORDER BY horodatage ASC
    ''', (agent_id,))
    rows = cursor.fetchall()
    conn.close()
    return [
        {
            'id': row[0],
            'machine_id': row[1],
            'task_id': row[2],
            'commande': row[3],
            'resultat': row[4],
            'horodatage': row[5],
        }
        for row in rows
    ]


def fetch_machine_sessions(agent_id):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('SELECT fenetre, touches FROM journaux_clavier WHERE machine_id = ? ORDER BY horodatage ASC', (agent_id,))
    rows = cursor.fetchall()
    conn.close()
    return [{'fenetre': row[0], 'touches': row[1]} for row in rows]
