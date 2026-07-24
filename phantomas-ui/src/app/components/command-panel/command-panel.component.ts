import {
  Component, OnInit, OnDestroy, signal, ChangeDetectionStrategy,
  ChangeDetectorRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AgentService } from '../../services/agent.service';
import { CommandResult } from '../../models/machine.model';
import { Subscription, interval } from 'rxjs';
import { switchMap, startWith } from 'rxjs/operators';

export interface TerminalTab {
  agentId: string;
  hostname: string;
  lines: TerminalLine[];
  inputValue: string;
  cmdHistory: string[];
  historyIndex: number;
  pollSub: Subscription | null;
  knownResultIds: Set<number>;
}

export interface TerminalLine {
  type: 'prompt' | 'output' | 'info' | 'error';
  text: string;
}

@Component({
  selector: 'app-command-panel',
  standalone: true,
  imports: [CommonModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="panel" [class.collapsed]="collapsed">
      <div class="panel-header">
        <div class="panel-tabs">
          @for (tab of tabs; track tab.agentId) {
            <button
              class="tab-btn"
              [class.active]="activeTabId === tab.agentId"
              (click)="selectTab(tab.agentId)"
            >
              <span class="tab-dot"></span>{{ tab.hostname }}
              <span class="tab-close" (click)="closeTab(tab.agentId, $event)">✕</span>
            </button>
          }
        </div>
        <div class="panel-controls">
          <button class="ctrl-btn" (click)="toggleCollapse()" [title]="collapsed ? 'Agrandir' : 'Réduire'">
            {{ collapsed ? '▲' : '▼' }}
          </button>
        </div>
      </div>
      @if (!collapsed) {
        @if (activeTab) {
          <div class="terminal-area">
            <div class="terminal-output" #outputEl>
              @for (line of activeTab.lines; track $index) {
                <div class="term-line" [class]="'term-' + line.type">{{ line.text }}</div>
              }
            </div>
            <div class="terminal-input-row">
              <span class="prompt-marker">$&nbsp;</span>
              <input
                class="term-input"
                type="text"
                [(ngModel)]="activeTab.inputValue"
                (keydown)="onKeydown($event, activeTab)"
                placeholder="Entrez une commande..."
                autocomplete="off"
                spellcheck="false"
              />
            </div>
          </div>
        } @else {
          <div class="no-tab">Aucun onglet ouvert.</div>
        }
      }
    </div>
  `,
  styles: [`
    .panel {
      position: fixed;
      bottom: 0;
      left: 0;
      right: 0;
      height: 280px;
      background: #0f1117;
      border-top: 1px solid #2e3340;
      z-index: 7000;
      display: flex;
      flex-direction: column;
      transition: height .2s ease;
    }
    .panel.collapsed { height: 36px; overflow: hidden; }

    .panel-header {
      display: flex;
      align-items: center;
      border-bottom: 1px solid #2e3340;
      background: #141720;
      flex-shrink: 0;
      height: 36px;
      overflow: hidden;
    }
    .panel-tabs {
      display: flex;
      align-items: center;
      flex: 1;
      overflow-x: auto;
      height: 100%;
    }
    .tab-btn {
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 0 14px;
      height: 100%;
      background: none;
      border: none;
      border-right: 1px solid #2e3340;
      color: #8892a4;
      font-size: 12px;
      cursor: pointer;
      white-space: nowrap;
      transition: background .12s, color .12s;
    }
    .tab-btn:hover { background: #1a1d23; color: #c8d0e0; }
    .tab-btn.active { background: #0f1117; color: #e8f0ff; border-bottom: 2px solid #4a8cff; }
    .tab-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #2ecc71;
      flex-shrink: 0;
    }
    .tab-close {
      font-size: 10px;
      color: #5a6575;
      margin-left: 4px;
      padding: 1px 3px;
      border-radius: 3px;
      transition: background .1s, color .1s;
    }
    .tab-close:hover { background: #c0392b; color: #fff; }

    .panel-controls {
      display: flex;
      align-items: center;
      padding: 0 10px;
    }
    .ctrl-btn {
      background: none;
      border: none;
      color: #5a6575;
      cursor: pointer;
      font-size: 12px;
      padding: 4px 6px;
      border-radius: 4px;
      transition: background .12s;
    }
    .ctrl-btn:hover { background: #2e3340; color: #c8d0e0; }

    .terminal-area {
      flex: 1;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }
    .terminal-output {
      flex: 1;
      overflow-y: auto;
      padding: 10px 14px;
      font-family: 'Courier New', monospace;
      font-size: 12px;
      line-height: 1.55;
    }
    .term-line { white-space: pre-wrap; word-break: break-all; }
    .term-prompt { color: #a0c8ff; }
    .term-output { color: #c8d8b0; }
    .term-info { color: #6adc8a; }
    .term-error { color: #e06060; }

    .terminal-input-row {
      display: flex;
      align-items: center;
      padding: 6px 14px;
      border-top: 1px solid #1e2230;
      background: #0d1015;
    }
    .prompt-marker {
      font-family: 'Courier New', monospace;
      font-size: 12px;
      color: #4a8cff;
      flex-shrink: 0;
    }
    .term-input {
      flex: 1;
      background: none;
      border: none;
      outline: none;
      color: #e0e8f0;
      font-family: 'Courier New', monospace;
      font-size: 12px;
      caret-color: #4a8cff;
    }

    .no-tab {
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      color: #4a5060;
      font-size: 12px;
    }
  `],
})
export class CommandPanelComponent implements OnDestroy {
  tabs: TerminalTab[] = [];
  activeTabId: string | null = null;
  collapsed = false;

  get activeTab(): TerminalTab | undefined {
    return this.tabs.find(t => t.agentId === this.activeTabId);
  }

  constructor(private agentService: AgentService, private cdr: ChangeDetectorRef) {}

  ngOnDestroy(): void {
    this.tabs.forEach(t => t.pollSub?.unsubscribe());
  }

  openTab(agentId: string, hostname: string): void {
    const existing = this.tabs.find(t => t.agentId === agentId);
    if (existing) {
      this.activeTabId = agentId;
      this.collapsed = false;
      this.cdr.markForCheck();
      return;
    }
    const tab: TerminalTab = {
      agentId,
      hostname,
      lines: [{ type: 'info', text: `Connecté à ${hostname} (${agentId})` }],
      inputValue: '',
      cmdHistory: [],
      historyIndex: -1,
      pollSub: null,
      knownResultIds: new Set(),
    };
    this.tabs.push(tab);
    this.activeTabId = agentId;
    this.collapsed = false;
    this.startResultPolling(tab);
    this.cdr.markForCheck();
  }

  closeTab(agentId: string, event: MouseEvent): void {
    event.stopPropagation();
    const idx = this.tabs.findIndex(t => t.agentId === agentId);
    if (idx === -1) return;
    this.tabs[idx].pollSub?.unsubscribe();
    this.tabs.splice(idx, 1);
    if (this.activeTabId === agentId) {
      this.activeTabId = this.tabs.length > 0 ? this.tabs[Math.max(0, idx - 1)].agentId : null;
    }
    this.cdr.markForCheck();
  }

  selectTab(agentId: string): void {
    this.activeTabId = agentId;
    this.cdr.markForCheck();
  }

  toggleCollapse(): void {
    this.collapsed = !this.collapsed;
    this.cdr.markForCheck();
  }

  onKeydown(event: KeyboardEvent, tab: TerminalTab): void {
    if (event.key === 'Enter') {
      const cmd = tab.inputValue.trim();
      if (!cmd) return;
      tab.lines.push({ type: 'prompt', text: `$ ${cmd}` });
      tab.cmdHistory.unshift(cmd);
      tab.historyIndex = -1;
      tab.inputValue = '';
      this.sendCommand(tab, cmd);
      this.cdr.markForCheck();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (tab.cmdHistory.length === 0) return;
      tab.historyIndex = Math.min(tab.historyIndex + 1, tab.cmdHistory.length - 1);
      tab.inputValue = tab.cmdHistory[tab.historyIndex];
      this.cdr.markForCheck();
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      tab.historyIndex = Math.max(tab.historyIndex - 1, -1);
      tab.inputValue = tab.historyIndex === -1 ? '' : tab.cmdHistory[tab.historyIndex];
      this.cdr.markForCheck();
    }
  }

  private sendCommand(tab: TerminalTab, cmd: string): void {
    this.agentService.queueCommand(tab.agentId, cmd).subscribe({
      next: () => {
        tab.lines.push({ type: 'info', text: '✓ Commande mise en file d\'attente' });
        this.cdr.markForCheck();
      },
      error: (err) => {
        tab.lines.push({ type: 'error', text: `Erreur d'envoi: ${err?.error?.message || err?.message || 'Inconnu'}` });
        this.cdr.markForCheck();
      },
    });
  }

  private startResultPolling(tab: TerminalTab): void {
    tab.pollSub = interval(3000).pipe(
      startWith(0),
      switchMap(() => this.agentService.getCommandHistory(tab.agentId)),
    ).subscribe({
      next: results => {
        let changed = false;
        for (const r of results) {
          if (!tab.knownResultIds.has(r.id)) {
            tab.knownResultIds.add(r.id);
            if (r.resultat) {
              tab.lines.push({ type: 'output', text: r.resultat });
              changed = true;
            }
          }
        }
        if (changed) this.cdr.markForCheck();
      },
      error: () => {},
    });
  }
}
