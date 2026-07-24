import {
  Component, Input, Output, EventEmitter, OnInit,
  HostListener, ChangeDetectionStrategy,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Machine } from '../../models/machine.model';
import { AgentService } from '../../services/agent.service';

function formatTs(ts: number): string {
  return new Date(ts * 1000).toLocaleString('fr-FR');
}

function timeSince(ts: number): string {
  const diff = Math.floor(Date.now() / 1000 - ts);
  if (diff < 60) return `il y a ${diff}s`;
  if (diff < 3600) return `il y a ${Math.floor(diff / 60)}min`;
  return `il y a ${Math.floor(diff / 3600)}h`;
}

@Component({
  selector: 'app-os-fiche',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="backdrop" (click)="onBackdropClick($event)">
      <div class="fiche-modal" role="dialog" aria-modal="true" (click)="$event.stopPropagation()">
        <div class="fiche-header">
          <h3 class="fiche-title">Fiche OS — {{ machine.hostname }}</h3>
          <button class="close-btn" (click)="closed.emit()" aria-label="Fermer">✕</button>
        </div>
        <div class="fiche-body">
          <div class="field-row">
            <span class="field-label">Identifiant</span>
            <span class="field-value mono">{{ machine.id }}</span>
          </div>
          <div class="field-row">
            <span class="field-label">Hostname</span>
            <span class="field-value">{{ machine.hostname }}</span>
          </div>
          <div class="field-row">
            <span class="field-label">Adresse IP</span>
            <span class="field-value mono">{{ machine.ip_address || '—' }}</span>
          </div>
          <div class="field-row">
            <span class="field-label">Adresse MAC</span>
            <span class="field-value mono">{{ machine.adresse_mac }}</span>
          </div>
          <div class="field-row">
            <span class="field-label">Système</span>
            <span class="field-value">{{ machine.os_version }}</span>
          </div>
          <div class="field-row">
            <span class="field-label">Architecture</span>
            <span class="field-value">{{ machine.architecture }}</span>
          </div>
          <div class="field-row">
            <span class="field-label">Statut</span>
            <span class="field-value status-badge" [class.active]="machine.statut === 'ACTIVE'">{{ machine.statut }}</span>
          </div>
          <div class="field-row">
            <span class="field-label">Dernière connexion</span>
            <span class="field-value">{{ formatTs(machine.derniere_connexion) }} <span class="ago">({{ timeSince(machine.derniere_connexion) }})</span></span>
          </div>
          <div class="field-row">
            <span class="field-label">Privilèges</span>
            <span class="field-value mono">{{ privileges }}</span>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .backdrop {
      position: fixed;
      inset: 0;
      background: rgba(0,0,0,.55);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 8000;
    }
    .fiche-modal {
      background: #1a1d23;
      border: 1px solid #2e3340;
      border-radius: 8px;
      width: 400px;
      max-width: 94vw;
      box-shadow: 0 12px 40px rgba(0,0,0,.7);
      overflow: hidden;
    }
    .fiche-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 14px 18px;
      border-bottom: 1px solid #2e3340;
      background: #141720;
    }
    .fiche-title {
      margin: 0;
      font-size: 13px;
      font-weight: 700;
      color: #c8d0e0;
    }
    .close-btn {
      background: none;
      border: none;
      color: #8892a4;
      font-size: 14px;
      cursor: pointer;
      width: 26px;
      height: 26px;
      border-radius: 4px;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: background .12s, color .12s;
    }
    .close-btn:hover { background: #c0392b; color: #fff; }
    .fiche-body { padding: 10px 0; }
    .field-row {
      display: flex;
      align-items: baseline;
      padding: 8px 18px;
      border-bottom: 1px solid #1e2230;
    }
    .field-row:last-child { border-bottom: none; }
    .field-label {
      width: 140px;
      flex-shrink: 0;
      font-size: 11px;
      font-weight: 600;
      color: #5a6575;
      text-transform: uppercase;
      letter-spacing: .05em;
    }
    .field-value {
      font-size: 12px;
      color: #b8c0d0;
      word-break: break-all;
    }
    .field-value.mono { font-family: 'Courier New', monospace; font-size: 11px; }
    .status-badge {
      font-size: 10px;
      font-weight: 700;
      letter-spacing: .06em;
      padding: 2px 8px;
      border-radius: 4px;
      background: #1e2230;
      color: #5a6070;
    }
    .status-badge.active { color: #2ecc71; background: #1a3028; }
    .ago { color: #4a5565; font-size: 11px; }
  `],
})
export class OsFicheComponent {
  @Input() machine!: Machine;
  @Output() closed = new EventEmitter<void>();

  readonly formatTs = formatTs;
  readonly timeSince = timeSince;

  get privileges(): string {
    const h = this.machine.hostname.toLowerCase();
    if (h.startsWith('master')) return 'root';
    if (h.startsWith('db')) return 'db_admin';
    if (h.startsWith('edge')) return 'firewall';
    if (h.startsWith('worker')) return 'app_user';
    return 'user';
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.closed.emit();
  }

  onBackdropClick(e: MouseEvent): void {
    this.closed.emit();
  }
}
