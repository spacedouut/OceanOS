/**
 * OceanOS WindowManager — creates/focuses/stacks windows, taskbar sync.
 */

import { Window } from './Window.js';

export class WindowManager {
  constructor({ container, taskbarEl, onWindowEvent } = {}) {
    this.container = container; // desktop-space element
    this.taskbarEl = taskbarEl;
    this.onWindowEvent = onWindowEvent;
    this.windows = new Map(); // id -> Window
    this._idCounter = 1;
    this._cascadeOffset = 28;
  }

  createWindow({ title, icon, width, height, x, y, content, resizable = true, pid = null, onCloseExtra } = {}) {
    const id = `win-${this._idCounter++}`;
    // cascade position
    const count = this.windows.size;
    const cx = x ?? 60 + (count * this._cascadeOffset) % 120;
    const cy = y ?? 40 + (count * this._cascadeOffset) % 80;

    const win = new Window({
      id, title, icon, width, height, x: cx, y: cy, resizable, content,
      onClose: (w) => {
        this.windows.delete(w.id);
        this._removeTaskbarEntry(w.id);
        this._updateFocusClasses(null);
        onCloseExtra?.(w);
        this.onWindowEvent?.({ type: 'close', window: w, pid });
      },
      onFocus: (w) => {
        this._updateFocusClasses(w.id);
        this._updateTaskbarActive(w.id);
        this.onWindowEvent?.({ type: 'focus', window: w, pid });
      },
      onMinimize: (w, minimized) => {
        this._updateTaskbarMinimized(w.id, minimized);
        this.onWindowEvent?.({ type: minimized ? 'minimize' : 'restore', window: w, pid });
      },
    });

    this.windows.set(id, win);
    this.container.appendChild(win.el);
    this._addTaskbarEntry(win);
    this._updateFocusClasses(id);
    this._updateTaskbarActive(id);
    return win;
  }

  closeWindow(id) {
    const w = this.windows.get(id);
    if (w) w.close(); // triggers onClose cleanup
  }

  focusWindow(id) {
    const w = this.windows.get(id);
    if (!w) return;
    if (w.minimized) w.restore();
    else w.focus();
  }

  getWindow(id) { return this.windows.get(id) ?? null; }

  _updateFocusClasses(activeId) {
    for (const [id, w] of this.windows) {
      if (id === activeId) w.el.classList.add('focused');
      else w.el.classList.remove('focused');
    }
  }

  // ---- taskbar ----

  _addTaskbarEntry(win) {
    if (!this.taskbarEl) return;
    const btn = document.createElement('button');
    btn.className = 'taskbar-item';
    btn.dataset.windowId = win.id;
    btn.innerHTML = `<span class="taskbar-item-icon">${win.icon}</span><span class="taskbar-item-title">${escapeHtml(win.title)}</span>`;
    btn.addEventListener('click', () => {
      const w = this.windows.get(win.id);
      if (!w) return;
      if (w.minimized) w.restore();
      else if (w.el.classList.contains('focused') && !w.minimized) w.minimize();
      else w.focus();
    });
    this.taskbarEl.appendChild(btn);
  }

  _removeTaskbarEntry(id) {
    this.taskbarEl?.querySelector(`[data-window-id="${CSS.escape(id)}"]`)?.remove();
  }

  _updateTaskbarActive(activeId) {
    if (!this.taskbarEl) return;
    for (const el of this.taskbarEl.querySelectorAll('.taskbar-item')) {
      el.classList.toggle('active', el.dataset.windowId === activeId);
    }
  }

  _updateTaskbarMinimized(id, minimized) {
    const el = this.taskbarEl?.querySelector(`[data-window-id="${CSS.escape(id)}"]`);
    if (el) el.classList.toggle('minimized', minimized);
  }
}

function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
