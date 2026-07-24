import {
  Component, Input, Output, EventEmitter,
  OnInit, OnDestroy, ElementRef, HostListener,
  ChangeDetectionStrategy,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Machine } from '../../models/machine.model';

@Component({
  selector: 'app-agent-popover',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="popover"
      (mouseenter)="onEnter()"
      (mouseleave)="onLeave()"
    >
      <button class="pop-item" (click)="fiche.emit(); close.emit()">
        <span class="pop-icon">🖥</span> Consulter la fiche de l'OS
      </button>
      <button class="pop-item" (click)="keylogs.emit(); close.emit()">
        <span class="pop-icon">⌨</span> Visualiser les frappes clavier
      </button>
      <button class="pop-item" (click)="command.emit(); close.emit()">
        <span class="pop-icon">$</span> Envoyer une commande
      </button>
    </div>
  `,
  styles: [`
    .popover {
      position: fixed;
      background: #1a1d23;
      border: 1px solid #2e3340;
      border-radius: 8px;
      padding: 6px 4px;
      box-shadow: 0 8px 28px rgba(0,0,0,.55);
      min-width: 210px;
      z-index: 9000;
    }
    .pop-item {
      display: flex;
      align-items: center;
      gap: 10px;
      width: 100%;
      padding: 9px 14px;
      background: none;
      border: none;
      color: #c8d0e0;
      font-size: 13px;
      cursor: pointer;
      border-radius: 5px;
      text-align: left;
      transition: background .12s, color .12s;
    }
    .pop-item:hover { background: #252a35; color: #e8f0ff; }
    .pop-icon { font-style: normal; width: 18px; text-align: center; }
  `],
})
export class AgentPopoverComponent implements OnDestroy {
  @Input() machine!: Machine;
  @Input() anchorX = 0;
  @Input() anchorY = 0;
  @Output() fiche = new EventEmitter<void>();
  @Output() keylogs = new EventEmitter<void>();
  @Output() command = new EventEmitter<void>();
  @Output() close = new EventEmitter<void>();

  private hovered = false;
  private closeTimer: ReturnType<typeof setTimeout> | null = null;

  onEnter(): void {
    this.hovered = true;
    if (this.closeTimer) { clearTimeout(this.closeTimer); this.closeTimer = null; }
  }

  onLeave(): void {
    this.hovered = false;
    this.scheduleClose();
  }

  scheduleClose(): void {
    this.closeTimer = setTimeout(() => { if (!this.hovered) this.close.emit(); }, 150);
  }

  cancelClose(): void {
    if (this.closeTimer) { clearTimeout(this.closeTimer); this.closeTimer = null; }
  }

  ngOnDestroy(): void {
    if (this.closeTimer) clearTimeout(this.closeTimer);
  }
}
