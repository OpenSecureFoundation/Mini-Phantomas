import {
  Component, Input, OnInit, OnDestroy,
  ChangeDetectionStrategy, ChangeDetectorRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { WindowShellComponent } from '../window-shell/window-shell.component';
import { WindowManagerService } from '../../services/window-manager.service';
import { AgentService } from '../../services/agent.service';
import { KeyLogEntry } from '../../models/machine.model';
import { Subscription, interval } from 'rxjs';
import { switchMap, startWith } from 'rxjs/operators';

@Component({
  selector: 'app-keylog-window',
  standalone: true,
  imports: [CommonModule, WindowShellComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-window-shell
      [windowId]="windowId"
      [title]="'Frappes clavier — ' + agentHostname"
      (closed)="onClosed()"
    >
      <div class="keylog-container">
        <div class="keylog-toolbar">
          <span class="keylog-count">{{ entries.length }} entrée(s)</span>
          <span class="live-badge">EN DIRECT</span>
        </div>
        <div class="keylog-scroll" #scrollEl>
          @if (entries.length === 0) {
            <div class="keylog-empty">Aucune frappe enregistrée pour cet agent.</div>
          }
          @for (e of entries; track $index) {
            <div class="keylog-entry">
              <span class="keylog-window-name">{{ e.fenetre }}</span>
              <span class="keylog-keys">{{ e.touches }}</span>
            </div>
          }
        </div>
      </div>
    </app-window-shell>
  `,
  styles: [`
    :host { display: contents; }
    .keylog-container {
      display: flex;
      flex-direction: column;
      height: 100%;
      overflow: hidden;
    }
    .keylog-toolbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 8px 14px;
      border-bottom: 1px solid #2e3340;
      background: #141720;
      flex-shrink: 0;
    }
    .keylog-count { font-size: 11px; color: #5a6575; }
    .live-badge {
      font-size: 10px;
      font-weight: 700;
      letter-spacing: .07em;
      color: #2ecc71;
      background: #1a3028;
      border-radius: 4px;
      padding: 2px 7px;
    }
    .keylog-scroll {
      flex: 1;
      overflow-y: auto;
      padding: 8px 0;
    }
    .keylog-empty {
      padding: 24px 16px;
      color: #4a5060;
      font-size: 12px;
      text-align: center;
    }
    .keylog-entry {
      display: flex;
      align-items: baseline;
      gap: 12px;
      padding: 6px 14px;
      border-bottom: 1px solid #1e2230;
    }
    .keylog-entry:last-child { border-bottom: none; }
    .keylog-window-name {
      width: 130px;
      flex-shrink: 0;
      font-size: 11px;
      color: #5a6575;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .keylog-keys {
      font-family: 'Courier New', monospace;
      font-size: 12px;
      color: #c8d8b0;
      word-break: break-all;
    }
  `],
})
export class KeylogWindowComponent implements OnInit, OnDestroy {
  @Input() windowId!: string;
  @Input() agentId!: string;
  @Input() agentHostname = '';

  entries: KeyLogEntry[] = [];
  private pollSub: Subscription | null = null;

  constructor(
    private wm: WindowManagerService,
    private agentService: AgentService,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
  this.pollSub = interval(4000).pipe(
    startWith(0),
    switchMap(() => this.agentService.getMachineDetail(this.agentId)),
  ).subscribe({
    next: detail => {
      console.log('=== DÉTAIL REÇU ===');
      console.log('Agent ID:', this.agentId);
      console.log('Detail complet:', detail);
      console.log('Keylogs reçus:', detail.keylogs);
      console.log('Nombre de keylogs:', detail.keylogs?.length || 0);
      
      this.entries = detail.keylogs || [];
      this.cdr.markForCheck();
    },
    error: (err) => {
      console.error('Erreur lors de la récupération des keylogs:', err);
    },
  });
}

  ngOnDestroy(): void {
    this.pollSub?.unsubscribe();
  }

  onClosed(): void {
    this.pollSub?.unsubscribe();
  }
}
