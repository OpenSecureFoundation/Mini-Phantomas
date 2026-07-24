import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { Machine, MachineDetail, CommandResult } from '../models/machine.model';

const BASE = 'http://localhost:5000/api/v1';

@Injectable({ providedIn: 'root' })
export class ApiService {
  constructor(private http: HttpClient) {}

  getMachines(): Observable<Machine[]> {
    return this.http.get<{ machines: Machine[] }>(`${BASE}/machines`).pipe(
      map(r => r.machines)
    );
  }

  getMachineDetail(agentId: string): Observable<MachineDetail> {
    return this.http.get<MachineDetail>(`${BASE}/machines/${agentId}`);
  }

  getCommandHistory(agentId: string): Observable<CommandResult[]> {
    return this.http.get<{ history: CommandResult[] }>(`${BASE}/machines/${agentId}/commands`).pipe(
      map(r => r.history)
    );
  }

  queueCommand(agentId: string, commande: string): Observable<{ status: string; message: string }> {
    return this.http.post<{ status: string; message: string }>(`${BASE}/agents/command`, {
      agent_id: agentId,
      commande,
    });
  }
}
