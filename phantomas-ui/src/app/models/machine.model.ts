export interface Machine {
  id: string;
  hostname: string;
  adresse_mac: string;
  ip_address: string;
  os_version: string;
  architecture: string;
  derniere_connexion: number;
  statut: 'ACTIVE' | 'INACTIF';
}

export interface CommandResult {
  id: number;
  machine_id: string;
  task_id: string | null;
  commande: string;
  resultat: string;
  horodatage: number;
}

export interface KeyLogEntry {
  fenetre: string;
  touches: string;
}

export interface MachineDetail {
  machine: Machine;
  history: CommandResult[];
  keylogs: KeyLogEntry[];
}
