from dataclasses import dataclass
from typing import Optional


@dataclass
class Machine:
    id: str
    hostname: str
    adresse_mac: str
    ip_address: str
    os_version: str
    architecture: str
    derniere_connexion: float
    statut: str

    @property
    def privilleges(self) -> str:
        if self.hostname.lower().startswith('master'):
            return 'root'
        if self.hostname.lower().startswith('db'):
            return 'db_admin'
        if self.hostname.lower().startswith('edge'):
            return 'firewall'
        if self.hostname.lower().startswith('worker'):
            return 'app_user'
        return 'user'

    @property
    def last_contact_iso(self) -> str:
        import time
        return time.strftime('%Y-%m-%d %H:%M:%S', time.localtime(self.derniere_connexion))


@dataclass
class CommandResult:
    id: int
    machine_id: str
    task_id: Optional[str]
    commande: str
    resultat: str
    horodatage: float

    @property
    def timestamp(self) -> str:
        import time
        return time.strftime('%Y-%m-%d %H:%M:%S', time.localtime(self.horodatage))


@dataclass
class KeyLogEntry:
    fenetre: str
    touches: str


@dataclass
class PackageBuildRequest:
    target: str
    auth_token: str
    deployment_type: str
