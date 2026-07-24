import { Injectable, signal } from '@angular/core';
import { Machine, MachineDetail } from '../models/machine.model';
import { ApiService } from './api.service';
import { interval, Subscription } from 'rxjs';
import { switchMap, startWith } from 'rxjs/operators';

@Injectable({ providedIn: 'root' })
export class AgentService {
  readonly machines = signal<Machine[]>([]);
  private pollSub: Subscription | null = null;

  constructor(private api: ApiService) {}

  startPolling(intervalMs = 5000): void {
    if (this.pollSub) return;
    this.pollSub = interval(intervalMs).pipe(
      startWith(0),
      switchMap(() => this.api.getMachines())
    ).subscribe({
      next: machines => this.machines.set(machines),
      error: () => {},
    });
  }

  stopPolling(): void {
    this.pollSub?.unsubscribe();
    this.pollSub = null;
  }

  getMachineDetail(agentId: string) {
    return this.api.getMachineDetail(agentId);
  }

  getCommandHistory(agentId: string) {
    return this.api.getCommandHistory(agentId);
  }

  queueCommand(agentId: string, commande: string) {
    return this.api.queueCommand(agentId, commande);
  }
}
