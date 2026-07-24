import {
  Component, Input, Output, EventEmitter, OnInit, OnDestroy,
  ElementRef, HostListener, ChangeDetectionStrategy, ChangeDetectorRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { WindowManagerService } from '../../services/window-manager.service';

@Component({
  selector: 'app-window-shell',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="window-shell"
      [class.minimized]="minimized"
      [style.width.px]="width"
      [style.height.px]="minimized ? 36 : height"
      [style.left.px]="x"
      [style.top.px]="y"
      [style.z-index]="zIndex"
      (mousedown)="onShellMousedown($event)"
    >
      <div class="window-titlebar" (mousedown)="startDrag($event)">
        <span class="window-title">{{ title }}</span>
        <div class="window-actions">
          <button class="win-btn minimize" (mousedown)="$event.stopPropagation()" (click)="toggleMinimize()" title="Minimiser">─</button>
          <button class="win-btn close" (mousedown)="$event.stopPropagation()" (click)="closeWindow()" title="Fermer">✕</button>
        </div>
      </div>
      <div class="window-body" [style.display]="minimized ? 'none' : 'flex'">
        <ng-content></ng-content>
      </div>
      @if (!minimized) {
        <div class="resize-handle n"  (mousedown)="startResize($event, 'n')"></div>
        <div class="resize-handle s"  (mousedown)="startResize($event, 's')"></div>
        <div class="resize-handle e"  (mousedown)="startResize($event, 'e')"></div>
        <div class="resize-handle w"  (mousedown)="startResize($event, 'w')"></div>
        <div class="resize-handle nw" (mousedown)="startResize($event, 'nw')"></div>
        <div class="resize-handle ne" (mousedown)="startResize($event, 'ne')"></div>
        <div class="resize-handle sw" (mousedown)="startResize($event, 'sw')"></div>
        <div class="resize-handle se" (mousedown)="startResize($event, 'se')"></div>
      }
    </div>
  `,
  styles: [`
    :host { display: contents; }

    .window-shell {
      position: fixed;
      background: #1a1d23;
      border: 1px solid #2e3340;
      border-radius: 6px;
      display: flex;
      flex-direction: column;
      box-shadow: 0 8px 32px rgba(0,0,0,.6);
      overflow: hidden;
      min-width: 240px;
      min-height: 36px;
    }
    .window-shell.minimized {
      overflow: hidden;
    }

    .window-titlebar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      height: 36px;
      min-height: 36px;
      padding: 0 10px;
      background: #141720;
      cursor: grab;
      user-select: none;
      border-bottom: 1px solid #2e3340;
      flex-shrink: 0;
    }
    .window-titlebar:active { cursor: grabbing; }

    .window-title {
      font-size: 12px;
      font-weight: 600;
      color: #b0b8cc;
      letter-spacing: .04em;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .window-actions { display: flex; gap: 6px; }

    .win-btn {
      width: 22px;
      height: 22px;
      border: none;
      border-radius: 4px;
      font-size: 11px;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: background .15s;
    }
    .win-btn.minimize { background: #2e3340; color: #8892a4; }
    .win-btn.minimize:hover { background: #3a4050; color: #e0e6f0; }
    .win-btn.close { background: #2e3340; color: #8892a4; }
    .win-btn.close:hover { background: #c0392b; color: #fff; }

    .window-body {
      flex: 1;
      overflow: hidden;
      display: flex;
      flex-direction: column;
    }

    /* Resize handles */
    .resize-handle {
      position: absolute;
      z-index: 10;
      transition: background .15s;
    }
    .resize-handle.n  { top: -3px; left: 8px; right: 8px; height: 8px; cursor: n-resize; }
    .resize-handle.s  { bottom: -3px; left: 8px; right: 8px; height: 8px; cursor: s-resize; }
    .resize-handle.e  { right: -3px; top: 8px; bottom: 8px; width: 8px; cursor: e-resize; }
    .resize-handle.w  { left: -3px; top: 8px; bottom: 8px; width: 8px; cursor: w-resize; }
    .resize-handle.nw { top: -3px; left: -3px; width: 14px; height: 14px; cursor: nw-resize; }
    .resize-handle.ne { top: -3px; right: -3px; width: 14px; height: 14px; cursor: ne-resize; }
    .resize-handle.sw { bottom: -3px; left: -3px; width: 14px; height: 14px; cursor: sw-resize; }
    .resize-handle.se { bottom: -3px; right: -3px; width: 14px; height: 14px; cursor: se-resize; }
    .resize-handle:hover { background: rgba(74, 140, 255, .25); }
    .resize-handle.se:hover, .resize-handle.nw:hover,
    .resize-handle.ne:hover, .resize-handle.sw:hover { background: rgba(74, 140, 255, .35); border-radius: 3px; }
  `],
})
export class WindowShellComponent implements OnInit, OnDestroy {
  @Input() windowId!: string;
  @Input() title = '';
  @Output() closed = new EventEmitter<void>();

  x = 100; y = 100; width = 600; height = 400;
  zIndex = 100;
  minimized = false;

  private dragging = false;
  private dragOffsetX = 0;
  private dragOffsetY = 0;

  private resizing = false;
  private resizeDir = '';
  private resizeStartX = 0;
  private resizeStartY = 0;
  private resizeStartW = 0;
  private resizeStartH = 0;
  private resizeStartLeft = 0;
  private resizeStartTop = 0;
  private minW = 240;
  private minH = 120;

  private boundMouseMove: (e: MouseEvent) => void;
  private boundMouseUp: (e: MouseEvent) => void;

  constructor(private wm: WindowManagerService, private cdr: ChangeDetectorRef) {
    this.boundMouseMove = this.onMouseMove.bind(this);
    this.boundMouseUp = this.onMouseUp.bind(this);
  }

  ngOnInit(): void {
    const state = this.wm.getWindow(this.windowId);
    if (state) {
      this.x = state.x; this.y = state.y;
      this.width = state.width; this.height = state.height;
      this.zIndex = state.zIndex;
      this.minimized = state.minimized;
    }
    document.addEventListener('mousemove', this.boundMouseMove);
    document.addEventListener('mouseup', this.boundMouseUp);
  }

  ngOnDestroy(): void {
    document.removeEventListener('mousemove', this.boundMouseMove);
    document.removeEventListener('mouseup', this.boundMouseUp);
  }

  onShellMousedown(e: MouseEvent): void {
    this.wm.bringToFront(this.windowId);
    const state = this.wm.getWindow(this.windowId);
    if (state) { this.zIndex = state.zIndex; this.cdr.markForCheck(); }
  }

  startDrag(e: MouseEvent): void {
    if (e.button !== 0) return;
    this.dragging = true;
    this.dragOffsetX = e.clientX - this.x;
    this.dragOffsetY = e.clientY - this.y;
    e.preventDefault();
  }

  startResize(e: MouseEvent, dir: string): void {
    if (e.button !== 0) return;
    this.resizing = true;
    this.resizeDir = dir;
    this.resizeStartX = e.clientX;
    this.resizeStartY = e.clientY;
    this.resizeStartW = this.width;
    this.resizeStartH = this.height;
    this.resizeStartLeft = this.x;
    this.resizeStartTop = this.y;
    e.preventDefault();
    e.stopPropagation();
  }

  private onMouseMove(e: MouseEvent): void {
    if (this.dragging) {
      this.x = Math.max(0, e.clientX - this.dragOffsetX);
      this.y = Math.max(0, e.clientY - this.dragOffsetY);
      this.cdr.markForCheck();
    } else if (this.resizing) {
      const dx = e.clientX - this.resizeStartX;
      const dy = e.clientY - this.resizeStartY;
      let newW = this.resizeStartW;
      let newH = this.resizeStartH;
      let newX = this.resizeStartLeft;
      let newY = this.resizeStartTop;
      const d = this.resizeDir;
      if (d.includes('e')) newW = Math.max(this.minW, this.resizeStartW + dx);
      if (d.includes('s')) newH = Math.max(this.minH, this.resizeStartH + dy);
      if (d.includes('w')) { newW = Math.max(this.minW, this.resizeStartW - dx); newX = this.resizeStartLeft + this.resizeStartW - newW; }
      if (d.includes('n')) { newH = Math.max(this.minH, this.resizeStartH - dy); newY = this.resizeStartTop + this.resizeStartH - newH; }
      this.width = newW; this.height = newH; this.x = newX; this.y = newY;
      this.cdr.markForCheck();
    }
  }

  private onMouseUp(_e: MouseEvent): void {
    if (this.dragging || this.resizing) {
      this.wm.updateGeometry(this.windowId, this.x, this.y, this.width, this.height);
    }
    this.dragging = false;
    this.resizing = false;
  }

  toggleMinimize(): void {
    this.minimized = !this.minimized;
    if (this.minimized) { this.wm.minimize(this.windowId); }
    else { this.wm.restore(this.windowId); }
    this.cdr.markForCheck();
  }

  closeWindow(): void {
    this.wm.close(this.windowId);
    this.closed.emit();
  }
}
