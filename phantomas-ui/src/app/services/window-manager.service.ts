import { Injectable, signal } from '@angular/core';

export interface WindowState {
  id: string;
  title: string;
  width: number;
  height: number;
  x: number;
  y: number;
  minimized: boolean;
  zIndex: number;
}

@Injectable({ providedIn: 'root' })
export class WindowManagerService {
  private _windows = signal<WindowState[]>([]);
  readonly windows = this._windows.asReadonly();
  private zCounter = 100;

  open(id: string, title: string, defaultWidth: number, defaultHeight: number): void {
    const existing = this._windows().find(w => w.id === id);
    if (existing) {
      this.restore(id);
      this.bringToFront(id);
      return;
    }
    const x = Math.max(40, (window.innerWidth - defaultWidth) / 2 + Math.random() * 60 - 30);
    const y = Math.max(40, (window.innerHeight - defaultHeight) / 2 + Math.random() * 60 - 30);
    this._windows.update(ws => [
      ...ws,
      { id, title, width: defaultWidth, height: defaultHeight, x, y, minimized: false, zIndex: ++this.zCounter },
    ]);
  }

  close(id: string): void {
    this._windows.update(ws => ws.filter(w => w.id !== id));
  }

  minimize(id: string): void {
    this._windows.update(ws => ws.map(w => w.id === id ? { ...w, minimized: true } : w));
  }

  restore(id: string): void {
    this._windows.update(ws => ws.map(w => w.id === id ? { ...w, minimized: false } : w));
  }

  bringToFront(id: string): void {
    this._windows.update(ws => ws.map(w => w.id === id ? { ...w, zIndex: ++this.zCounter } : w));
  }

  updateGeometry(id: string, x: number, y: number, width: number, height: number): void {
    this._windows.update(ws => ws.map(w => w.id === id ? { ...w, x, y, width, height } : w));
  }

  getWindow(id: string): WindowState | undefined {
    return this._windows().find(w => w.id === id);
  }

  isOpen(id: string): boolean {
    return this._windows().some(w => w.id === id);
  }

  isMinimized(id: string): boolean {
    return this._windows().find(w => w.id === id)?.minimized ?? false;
  }
}
