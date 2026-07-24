import {
  Component, OnInit, OnDestroy, signal, ViewChild,
  ChangeDetectionStrategy, ChangeDetectorRef, computed,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import { bootstrapApplication } from '@angular/platform-browser';
import { AgentListComponent } from './app/components/agent-list/agent-list.component';
import { OsFicheComponent } from './app/components/os-fiche/os-fiche.component';
import { KeylogWindowComponent } from './app/components/keylog-window/keylog-window.component';
import { CommandPanelComponent } from './app/components/command-panel/command-panel.component';
import { Machine } from './app/models/machine.model';
import { WindowManagerService } from './app/services/window-manager.service';

interface KeylogInstance {
  windowId: string;
  agentId: string;
  hostname: string;
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    AgentListComponent,
    OsFicheComponent,
    KeylogWindowComponent,
    CommandPanelComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="layout">
      <header class="top-bar">
        <div class="brand">
          <span class="brand-icon">◈</span>
          <span class="brand-name">MINI PHANTOMAS</span>
        </div>
        <div class="header-meta">
          <span class="meta-badge">Panneau de contrôle</span>
        </div>
      </header>

      <main class="main-content" [style.padding-bottom.px]="hasTabs ? 285 : 0">
        <div class="sidebar">
          <app-agent-list></app-agent-list>
        </div>
        <div class="workspace">
          <div class="workspace-hint">
            <p>Survolez un agent pour accéder aux options de supervision.</p>
          </div>
        </div>
      </main>

      @if (showCommandPanel) {
        <app-command-panel #commandPanel></app-command-panel>
      }

      @for (kl of keylogs(); track kl.windowId) {
        @if (wm.isOpen(kl.windowId)) {
          <app-keylog-window
            [windowId]="kl.windowId"
            [agentId]="kl.agentId"
            [agentHostname]="kl.hostname"
          ></app-keylog-window>
        }
      }

      @if (ficheMachine()) {
        <app-os-fiche
          [machine]="ficheMachine()!"
          (closed)="ficheMachine.set(null)"
        ></app-os-fiche>
      }
    </div>
  `,
  styles: [`
    :host { display: block; height: 100vh; overflow: hidden; }

    .layout {
      display: flex;
      flex-direction: column;
      height: 100vh;
      background: #0d1015;
      color: #c8d0e0;
    }

    .top-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      height: 52px;
      padding: 0 24px;
      background: #141720;
      border-bottom: 1px solid #2e3340;
      flex-shrink: 0;
      z-index: 100;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .brand-icon {
      font-size: 18px;
      color: #4a8cff;
    }
    .brand-name {
      font-size: 15px;
      font-weight: 700;
      color: #e0e6f0;
      letter-spacing: .04em;
    }
    .meta-badge {
      font-size: 11px;
      font-weight: 600;
      letter-spacing: .07em;
      color: #5a6575;
      background: #1a1d23;
      border: 1px solid #2e3340;
      border-radius: 5px;
      padding: 3px 10px;
    }

    .main-content {
      display: flex;
      flex: 1;
      overflow: hidden;
      transition: padding-bottom .2s;
    }

    .sidebar {
      width: 340px;
      flex-shrink: 0;
      border-right: 1px solid #2e3340;
      background: #141720;
      overflow: hidden;
      display: flex;
      flex-direction: column;
    }

    .workspace {
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
    }

    .workspace-hint {
      text-align: center;
      color: #3a4050;
      font-size: 13px;
      pointer-events: none;
    }
  `],
})
export class AppComponent implements OnInit, OnDestroy {
  @ViewChild('commandPanel') commandPanelRef?: CommandPanelComponent;

  ficheMachine = signal<Machine | null>(null);
  keylogs = signal<KeylogInstance[]>([]);
  showCommandPanel = false;

  get hasTabs(): boolean {
    return this.showCommandPanel && (this.commandPanelRef?.tabs.length ?? 0) > 0;
  }

  constructor(public wm: WindowManagerService, private cdr: ChangeDetectorRef) {}

  ngOnInit(): void {
    document.addEventListener('open-fiche', this.onOpenFiche);
    document.addEventListener('open-keylogs', this.onOpenKeylogs);
    document.addEventListener('open-command', this.onOpenCommand);
  }

  ngOnDestroy(): void {
    document.removeEventListener('open-fiche', this.onOpenFiche);
    document.removeEventListener('open-keylogs', this.onOpenKeylogs);
    document.removeEventListener('open-command', this.onOpenCommand);
  }

  private onOpenFiche = (e: Event) => {
    const machine = (e as CustomEvent).detail as Machine;
    this.ficheMachine.set(machine);
    this.cdr.markForCheck();
  };

  private onOpenKeylogs = (e: Event) => {
    const machine = (e as CustomEvent).detail as Machine;
    const windowId = `keylog-${machine.id}`;
    const existing = this.keylogs().find(k => k.windowId === windowId);
    if (!existing) {
      this.keylogs.update(ks => [...ks, { windowId, agentId: machine.id, hostname: machine.hostname }]);
      this.wm.open(windowId, `Frappes — ${machine.hostname}`, 560, 380);
    } else {
      this.wm.restore(windowId);
      this.wm.bringToFront(windowId);
    }
    this.cdr.markForCheck();
  };

  private onOpenCommand = (e: Event) => {
    const machine = (e as CustomEvent).detail as Machine;
    if (!this.showCommandPanel) {
      this.showCommandPanel = true;
      this.cdr.markForCheck();
      setTimeout(() => {
        this.commandPanelRef?.openTab(machine.id, machine.hostname);
        this.cdr.markForCheck();
      }, 0);
    } else {
      this.commandPanelRef?.openTab(machine.id, machine.hostname);
      this.cdr.markForCheck();
    }
  };
}

bootstrapApplication(AppComponent, {
  providers: [provideHttpClient()],
});
