import {
  Component, OnInit, OnDestroy, signal, computed,
  ChangeDetectionStrategy, ChangeDetectorRef, ViewContainerRef,
  ComponentRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { AgentService } from '../../services/agent.service';
import { WindowManagerService } from '../../services/window-manager.service';
import { Machine } from '../../models/machine.model';
import { AgentPopoverComponent } from '../agent-popover/agent-popover.component';

type ViewMode = 'graph' | 'list';

@Component({
  selector: 'app-agent-list',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="agent-list">
      <div class="list-header">
        <div class="header-left">
          <h2 class="list-title">Agents supervisés</h2>
          <span class="agent-count">{{ machines().length }} agent(s)</span>
        </div>
        <div class="view-toggle">
          <button
            class="toggle-btn"
            [class.active]="viewMode() === 'graph'"
            (click)="setView('graph')"
            title="Vue graphe"
          >
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
              <circle cx="8" cy="3" r="2" fill="currentColor"/>
              <circle cx="3" cy="13" r="2" fill="currentColor"/>
              <circle cx="13" cy="13" r="2" fill="currentColor"/>
              <line x1="8" y1="5" x2="3.5" y2="11" stroke="currentColor" stroke-width="1.2"/>
              <line x1="8" y1="5" x2="12.5" y2="11" stroke="currentColor" stroke-width="1.2"/>
            </svg>
          </button>
          <button
            class="toggle-btn"
            [class.active]="viewMode() === 'list'"
            (click)="setView('list')"
            title="Vue liste"
          >
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
              <line x1="2" y1="4" x2="14" y2="4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
              <line x1="2" y1="8" x2="14" y2="8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
              <line x1="2" y1="12" x2="14" y2="12" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
            </svg>
          </button>
        </div>
      </div>

      <div class="list-body">
        @if (machines().length === 0) {
          <div class="empty-state">Aucun agent connecté</div>
        }

        <!-- Graph view -->
        @if (viewMode() === 'graph') {
          <div class="graph-view">
            @for (m of machines(); track m.id) {
              <div
                class="graph-node"
                [class.active]="m.statut === 'ACTIVE'"
                (mouseenter)="showPopover($event, m)"
                (mouseleave)="onNodeLeave(m)"
              >
                <div class="node-icon">
                  <svg width="28" height="28" viewBox="0 0 32 32" fill="none">
                    <rect x="4" y="6" width="24" height="18" rx="2" stroke="currentColor" stroke-width="1.5"/>
                    <line x1="4" y1="11" x2="28" y2="11" stroke="currentColor" stroke-width="1.5"/>
                    <circle cx="7" cy="8.5" r="0.8" fill="currentColor"/>
                    <circle cx="9.5" cy="8.5" r="0.8" fill="currentColor"/>
                    <line x1="12" y1="28" x2="20" y2="28" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
                    <line x1="16" y1="24" x2="16" y2="28" stroke="currentColor" stroke-width="1.5"/>
                  </svg>
                </div>
                <span class="node-hostname">{{ m.hostname }}</span>
                <span class="node-meta">{{ m.ip_address || '—' }}</span>
                <span class="node-status" [class.active]="m.statut === 'ACTIVE'">{{ m.statut }}</span>
              </div>
            }
          </div>
        }

        <!-- List view -->
        @if (viewMode() === 'list') {
          <div class="list-view">
            @for (m of machines(); track m.id) {
              <div
                class="agent-row"
                (mouseenter)="showPopover($event, m)"
                (mouseleave)="onRowLeave(m)"
              >
                <span class="status-dot" [class.active]="m.statut === 'ACTIVE'"></span>
                <div class="agent-info">
                  <span class="agent-hostname">{{ m.hostname }}</span>
                  <span class="agent-meta">{{ m.ip_address || '—' }} · {{ m.os_version }}</span>
                </div>
                <span class="agent-status" [class.active]="m.statut === 'ACTIVE'">{{ m.statut }}</span>
              </div>
            }
          </div>
        }
      </div>
    </div>
  `,
  styles: [`
    .agent-list {
      display: flex;
      flex-direction: column;
      height: 100%;
    }
    .list-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 18px 20px 12px;
      border-bottom: 1px solid #2e3340;
    }
    .header-left {
      display: flex;
      align-items: baseline;
      gap: 10px;
    }
    .list-title {
      font-size: 15px;
      font-weight: 700;
      color: #e0e6f0;
      margin: 0;
    }
    .agent-count {
      font-size: 12px;
      color: #5a6070;
    }
    .view-toggle {
      display: flex;
      gap: 4px;
      background: #1a1d23;
      border: 1px solid #2e3340;
      border-radius: 6px;
      padding: 2px;
    }
    .toggle-btn {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 28px;
      height: 28px;
      border: none;
      border-radius: 4px;
      background: none;
      color: #5a6575;
      cursor: pointer;
      transition: background .12s, color .12s;
    }
    .toggle-btn:hover { background: #252a35; color: #b0b8cc; }
    .toggle-btn.active { background: #4a8cff; color: #fff; }

    .list-body {
      flex: 1;
      overflow-y: auto;
    }
    .empty-state {
      padding: 32px 20px;
      color: #4a5060;
      font-size: 13px;
      text-align: center;
    }

    /* Graph view */
    .graph-view {
      display: flex;
      flex-wrap: wrap;
      gap: 14px;
      padding: 20px;
      justify-content: center;
    }
    .graph-node {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 6px;
      padding: 16px 14px;
      background: #1a1d23;
      border: 1px solid #2e3340;
      border-radius: 10px;
      width: 130px;
      cursor: default;
      transition: border-color .15s, box-shadow .15s, transform .1s;
      position: relative;
    }
    .graph-node:hover {
      border-color: #4a8cff;
      box-shadow: 0 4px 16px rgba(74, 140, 255, .15);
      transform: translateY(-2px);
    }
    .graph-node.active {
      border-color: #2ecc7140;
    }
    .graph-node.active .node-icon {
      color: #2ecc71;
    }
    .graph-node .node-icon {
      color: #5a6575;
      margin-bottom: 4px;
    }
    .node-hostname {
      font-size: 12px;
      font-weight: 600;
      color: #c8d0e0;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      max-width: 110px;
    }
    .node-meta {
      font-size: 10px;
      color: #5a6575;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      max-width: 110px;
    }
    .node-status {
      font-size: 9px;
      font-weight: 700;
      letter-spacing: .06em;
      color: #5a6070;
      background: #1e2230;
      border-radius: 4px;
      padding: 2px 7px;
      margin-top: 2px;
    }
    .node-status.active { color: #2ecc71; background: #1a3028; }

    /* List view */
    .agent-row {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 12px 20px;
      border-bottom: 1px solid #1e2230;
      cursor: default;
      transition: background .12s;
      position: relative;
    }
    .agent-row:hover { background: #1f2330; }
    .status-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: #3a4050;
      flex-shrink: 0;
    }
    .status-dot.active { background: #2ecc71; box-shadow: 0 0 6px #2ecc7180; }
    .agent-info {
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 2px;
      min-width: 0;
    }
    .agent-hostname {
      font-size: 13px;
      font-weight: 600;
      color: #c8d0e0;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .agent-meta {
      font-size: 11px;
      color: #5a6575;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .agent-status {
      font-size: 10px;
      font-weight: 700;
      letter-spacing: .06em;
      color: #5a6070;
      background: #1e2230;
      border-radius: 4px;
      padding: 2px 7px;
    }
    .agent-status.active { color: #2ecc71; background: #1a3028; }
  `],
})
export class AgentListComponent implements OnInit, OnDestroy {
  readonly machines = computed(() => this._agentService.machines());
  readonly viewMode = signal<ViewMode>('graph');

  private popoverRef: ComponentRef<AgentPopoverComponent> | null = null;
  private hoveredMachineId: string | null = null;

  constructor(
    private _agentService: AgentService,
    private _wm: WindowManagerService,
    private _vcr: ViewContainerRef,
    private _cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this._agentService.startPolling();
  }

  ngOnDestroy(): void {
    this.destroyPopover();
  }

  setView(mode: ViewMode): void {
    this.viewMode.set(mode);
  }

  showPopover(event: MouseEvent, machine: Machine): void {
    if (this.hoveredMachineId === machine.id) return;
    this.destroyPopover();
    this.hoveredMachineId = machine.id;

    const row = event.currentTarget as HTMLElement;
    const rect = row.getBoundingClientRect();

    const ref = this._vcr.createComponent(AgentPopoverComponent);
    ref.instance.machine = machine;
    this.popoverRef = ref;

    ref.instance.fiche.subscribe(() => this.openFiche(machine));
    ref.instance.keylogs.subscribe(() => this.openKeylogs(machine));
    ref.instance.command.subscribe(() => this.openCommand(machine));
    ref.instance.close.subscribe(() => { this.destroyPopover(); this.hoveredMachineId = null; });

    document.body.appendChild(ref.location.nativeElement);

    const el = ref.location.nativeElement.querySelector('.popover') as HTMLElement;
    if (el) {
      const popW = 220;
      let left = rect.right + 8;
      if (left + popW > window.innerWidth) left = rect.left - popW - 8;
      el.style.left = `${left}px`;
      el.style.top = `${rect.top}px`;
    }
    ref.changeDetectorRef.detectChanges();
  }

  onRowLeave(machine: Machine): void {
    if (this.hoveredMachineId !== machine.id) return;
    this.popoverRef?.instance.scheduleClose();
  }

  onNodeLeave(machine: Machine): void {
    if (this.hoveredMachineId !== machine.id) return;
    this.popoverRef?.instance.scheduleClose();
  }

  private destroyPopover(): void {
    if (this.popoverRef) {
      const el = this.popoverRef.location.nativeElement;
      if (el.parentNode) el.parentNode.removeChild(el);
      this.popoverRef.destroy();
      this.popoverRef = null;
    }
  }

  openFiche(machine: Machine): void {
    const event = new CustomEvent('open-fiche', { detail: machine, bubbles: true });
    document.dispatchEvent(event);
  }

  openKeylogs(machine: Machine): void {
    const event = new CustomEvent('open-keylogs', { detail: machine, bubbles: true });
    document.dispatchEvent(event);
  }

  openCommand(machine: Machine): void {
    const event = new CustomEvent('open-command', { detail: machine, bubbles: true });
    document.dispatchEvent(event);
  }
}
