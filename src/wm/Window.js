/**
 * OceanOS Window — DOM representation + drag/resize/focus logic.
 * Uses existing Material 3 CSS: .process-window, .window-titlebar, .window-content, .window-controls
 */

let _zCounter = 10;

export class Window {
  constructor({ id, title, icon = '◇', width = 520, height = 360, x = 80, y = 80, resizable = true, content = null, onClose, onFocus, onMinimize }) {
    this.id = id;
    this.title = title;
    this.icon = icon;
    this.width = width;
    this.height = height;
    this.x = x; this.y = y;
    this.resizable = resizable;
    this.minimized = false;
    this.maximized = false;
    this._prevBounds = null;
    this.onClose = onClose;
    this.onFocus = onFocus;
    this.onMinimize = onMinimize;
    this._content = content; // HTMLElement or function returning HTMLElement

    this.el = this._buildElement();
    this._bindDrag();
    if (resizable) this._bindResize();
    this.focus();
  }

  _buildElement() {
    const win = document.createElement('div');
    win.className = 'process-window';
    win.dataset.windowId = this.id;
    win.style.left = this.x + 'px';
    win.style.top = this.y + 'px';
    win.style.width = this.width + 'px';
    win.style.height = this.height + 'px';
    win.tabIndex = 0;

    const titlebar = document.createElement('div');
    titlebar.className = 'window-titlebar';
    titlebar.innerHTML = `
      <div class="window-title" style="display:flex;align-items:center;gap:8px;user-select:none;">
        <span class="window-icon" aria-hidden="true">${this.icon}</span>
        <span class="window-title-text">${escapeHtml(this.title)}</span>
      </div>
      <div class="window-controls">
        <button class="win-btn win-minimize" aria-label="Minimize" title="Minimize">─</button>
        <button class="win-btn win-maximize" aria-label="Maximize" title="Maximize">□</button>
        <button class="win-btn win-close" aria-label="Close" title="Close">✕</button>
      </div>`;

    const content = document.createElement('div');
    content.className = 'window-content';

    // Allow content to be HTMLElement or factory
    if (this._content instanceof HTMLElement) content.appendChild(this._content);
    else if (typeof this._content === 'function') {
      const node = this._content();
      if (node instanceof HTMLElement) content.appendChild(node);
      else content.textContent = String(node ?? '');
    } else if (this._content != null) {
      content.textContent = String(this._content);
    }

    win.appendChild(titlebar);
    win.appendChild(content);

    // controls
    titlebar.querySelector('.win-minimize').addEventListener('click', () => this.minimize());
    titlebar.querySelector('.win-maximize').addEventListener('click', () => this.toggleMaximize());
    titlebar.querySelector('.win-close').addEventListener('click', () => this.close());

    // focus on mousedown
    win.addEventListener('pointerdown', () => this.focus());

    // store refs
    this._titlebar = titlebar;
    this._contentEl = content;

    return win;
  }

  get contentEl() { return this._contentEl; }

  setTitle(title) {
    this.title = title;
    const t = this.el.querySelector('.window-title-text');
    if (t) t.textContent = title;
  }

  focus() {
    this.el.style.zIndex = String(++_zCounter);
    this.el.classList.add('focused');
    this.onFocus?.(this);
    // remove focused from siblings — handled by WindowManager
  }

  minimize() {
    this.minimized = true;
    this.el.style.display = 'none';
    this.onMinimize?.(this, true);
  }

  restore() {
    this.minimized = false;
    this.el.style.display = '';
    this.focus();
    this.onMinimize?.(this, false);
  }

  toggleMaximize() {
    const container = this.el.parentElement;
    if (!container) return;
    if (!this.maximized) {
      this._prevBounds = { x: this.x, y: this.y, w: this.width, h: this.height };
      this.el.style.left = '0px';
      this.el.style.top = '0px';
      this.el.style.width = '100%';
      this.el.style.height = '100%';
      this.el.style.borderRadius = '0';
      this.maximized = true;
    } else {
      const b = this._prevBounds;
      this.x = b.x; this.y = b.y; this.width = b.w; this.height = b.h;
      this.el.style.left = b.x + 'px';
      this.el.style.top = b.y + 'px';
      this.el.style.width = b.w + 'px';
      this.el.style.height = b.h + 'px';
      this.el.style.borderRadius = '';
      this.maximized = false;
    }
    // update maximize icon
    const btn = this.el.querySelector('.win-maximize');
    if (btn) btn.textContent = this.maximized ? '❐' : '□';
  }

  close() {
    this.el.remove();
    this.onClose?.(this);
  }

  bringToFront() { this.focus(); }

  // ---- drag (pointer events, constrained to container) ----
  _bindDrag() {
    let startX = 0, startY = 0, origX = 0, origY = 0, dragging = false;

    const onPointerMove = (e) => {
      if (!dragging) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      const parent = this.el.parentElement;
      const pr = parent?.getBoundingClientRect();
      // constrain within parent
      let nx = origX + dx;
      let ny = origY + dy;
      if (pr) {
        const maxX = pr.width - this.el.offsetWidth;
        const maxY = pr.height - this.el.offsetHeight;
        nx = Math.max(0, Math.min(nx, maxX));
        ny = Math.max(0, Math.min(ny, maxY));
      }
      this.x = nx; this.y = ny;
      this.el.style.left = nx + 'px';
      this.el.style.top = ny + 'px';
    };

    const onPointerUp = () => {
      if (!dragging) return;
      dragging = false;
      this._titlebar.releasePointerCapture?.(this._dragPointerId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      this.el.style.transition = '';
    };

    this._titlebar.addEventListener('pointerdown', (e) => {
      if (this.maximized) return;
      if (e.target.closest('.window-controls')) return;
      e.preventDefault();
      dragging = true;
      startX = e.clientX; startY = e.clientY;
      origX = this.x; origY = this.y;
      this.focus();
      this._dragPointerId = e.pointerId;
      try { this._titlebar.setPointerCapture(e.pointerId); } catch {}
      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);
    });
  }

  _bindResize() {
    // create 3 resize handles: se, e, s
    const handles = [
      { dir: 'se', cursor: 'nwse-resize', cls: 'resize-handle-se' },
      { dir: 'e', cursor: 'ew-resize', cls: 'resize-handle-e' },
      { dir: 's', cursor: 'ns-resize', cls: 'resize-handle-s' },
    ];
    for (const h of handles) {
      const el = document.createElement('div');
      el.className = `resize-handle ${h.cls}`;
      el.style.cssText += `position:absolute;${h.dir === 'e' ? 'right:0;top:0;width:8px;height:100%;' : ''}${h.dir === 's' ? 'left:0;bottom:0;width:100%;height:8px;' : ''}${h.dir === 'se' ? 'right:0;bottom:0;width:16px;height:16px;' : ''}cursor:${h.cursor};touch-action:none;`;
      this.el.appendChild(el);

      let sx = 0, sy = 0, sw = 0, sh = 0, active = false;
      const onMove = (e) => {
        if (!active || this.maximized) return;
        const dx = e.clientX - sx;
        const dy = e.clientY - sy;
        if (h.dir === 'e' || h.dir === 'se') {
          const nw = Math.max(280, Math.min(sw + dx, window.innerWidth - this.x - 8));
          this.width = nw; this.el.style.width = nw + 'px';
        }
        if (h.dir === 's' || h.dir === 'se') {
          const parent = this.el.parentElement;
          const maxH = parent ? parent.clientHeight - this.y : window.innerHeight - this.y;
          const nh = Math.max(160, Math.min(sh + dy, maxH - 2));
          this.height = nh; this.el.style.height = nh + 'px';
        }
      };
      const onUp = () => {
        active = false;
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      };
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault(); e.stopPropagation();
        active = true; sx = e.clientX; sy = e.clientY; sw = this.width; sh = this.height;
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
      });
    }
  }
}

function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
