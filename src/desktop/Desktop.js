/**
 * Desktop — assembles the OS chrome: boot screen, desktop, taskbar, start menu, icons.
 * Delegates window creation to WindowManager and app launching to the registry.
 */

import { WindowManager } from '../wm/WindowManager.js';
import { createTerminalContent } from '../apps/Terminal.js';
import { createFileExplorerContent } from '../apps/FileExplorer.js';
import { createTextEditorContent } from '../apps/TextEditor.js';
import { createAboutContent } from '../apps/About.js';

export class Desktop {
  constructor(kernel, rootEl) {
    this.kernel = kernel;
    this.rootEl = rootEl;
    this.wm = null;
    this.apps = this._buildAppRegistry();
  }

  _buildAppRegistry() {
    return [
      { id: 'terminal', name: 'Terminal', icon: '⌘', desc: 'Shell · ls, cat, echo, mkdir', create: () => createTerminalContent(this.kernel), width: 560, height: 380 },
      { id: 'files', name: 'Files', icon: '📁', desc: 'Browse /home · create & delete', create: () => createFileExplorerContent(this.kernel), width: 520, height: 420 },
      { id: 'editor', name: 'Text Editor', icon: '📝', desc: 'Edit files · Ctrl+S to save', create: () => createTextEditorContent(this.kernel), width: 560, height: 420 },
      { id: 'about', name: 'About', icon: '🌊', desc: 'System info & revival notes', create: () => createAboutContent(this.kernel), width: 560, height: 420 },
    ];
  }

  async boot() {
    this._showBootScreen();
    await this._simulateBoot();
    this._renderDesktop();
    // open a couple demo windows after a beat
    setTimeout(() => this.launch('about'), 250);
    setTimeout(() => this.launch('terminal'), 500);
  }

  _showBootScreen() {
    this.rootEl.textContent = '';
    const boot = document.createElement('div');
    boot.className = 'boot-screen';
    boot.id = 'boot-screen';
    boot.innerHTML = `
      <div class="boot-logo">Ocean<span>OS</span></div>
      <div class="boot-subtitle">Material 3 · web operating system</div>
      <div class="loading-bar"><div class="loading-progress" id="boot-progress"></div></div>
      <div class="boot-dots" id="boot-dots">Initializing kernel…</div>`;
    this.rootEl.appendChild(boot);
    this._bootEl = boot;
  }

  _simulateBoot() {
    const steps = [
      { pct: 20, text: 'Mounting filesystem…' },
      { pct: 45, text: 'Starting window manager…' },
      { pct: 70, text: 'Loading desktop…' },
      { pct: 90, text: 'Launching apps…' },
      { pct: 100, text: 'Ready' },
    ];
    return new Promise((resolve) => {
      let i = 0;
      const tick = () => {
        if (i >= steps.length) return resolve();
        const s = steps[i++];
        const bar = this._bootEl?.querySelector('#boot-progress');
        const dots = this._bootEl?.querySelector('#boot-dots');
        if (bar) bar.style.width = s.pct + '%';
        if (dots) dots.textContent = s.text;
        setTimeout(tick, i === steps.length ? 350 : 280);
      };
      setTimeout(tick, 200);
    });
  }

  _renderDesktop() {
    this.rootEl.textContent = '';
    const desktop = document.createElement('div');
    desktop.className = 'desktop';

    const space = document.createElement('div');
    space.className = 'desktop-space';
    space.id = 'desktop-space';

    const taskbar = document.createElement('div');
    taskbar.className = 'taskbar';

    const left = document.createElement('div'); left.className = 'taskbar-left';
    const startBtn = document.createElement('button'); startBtn.className = 'start-button'; startBtn.textContent = '◈ Ocean';
    left.appendChild(startBtn);

    const center = document.createElement('div'); center.className = 'taskbar-center'; center.id = 'taskbar-items';
    const right = document.createElement('div'); right.className = 'taskbar-right';
    const clock = document.createElement('span'); clock.id = 'taskbar-clock';
    right.appendChild(clock);

    taskbar.append(left, center, right);
    desktop.append(space, taskbar);
    this.rootEl.appendChild(desktop);

    // start menu
    const menu = document.createElement('div'); menu.className = 'start-menu hidden'; menu.id = 'start-menu';
    menu.innerHTML = `<div class="start-menu-header">Apps</div>`;
    for (const app of this.apps) {
      const b = document.createElement('button'); b.className = 'start-menu-item';
      b.innerHTML = `<span class="app-icon">${app.icon}</span><span class="app-meta"><span class="app-name">${app.name}</span><span class="app-desc">${app.desc}</span></span>`;
      b.addEventListener('click', () => { menu.classList.add('hidden'); this.launch(app.id); });
      menu.appendChild(b);
    }
    // add a footer with version
    const footer = document.createElement('div');
    footer.style.cssText = 'padding:8px 8px 2px;font-size:11px;color:var(--md-on-surface-variant);border-top:1px solid var(--md-outline-variant);margin-top:4px;';
    footer.textContent = `OceanOS ${this.kernel.version} · ${this.kernel.getTime()}`;
    menu.appendChild(footer);
    space.appendChild(menu);

    // desktop icons (left side)
    const icons = document.createElement('div'); icons.className = 'desktop-icons';
    for (const app of this.apps) {
      const d = document.createElement('div'); d.className = 'desktop-icon';
      d.innerHTML = `<span class="dicon">${app.icon}</span><span class="dlabel">${app.name}</span>`;
      d.addEventListener('dblclick', () => this.launch(app.id));
      d.addEventListener('click', () => {
        // single click selects, double launches — visual hint
        for (const el of icons.querySelectorAll('.desktop-icon')) el.style.background = '';
        d.style.background = 'color-mix(in srgb, var(--md-primary) 18%, transparent)';
      });
      icons.appendChild(d);
    }
    space.appendChild(icons);

    // dismiss start menu on outside click
    const onDocClick = (e) => {
      if (!menu.classList.contains('hidden') && !menu.contains(e.target) && e.target !== startBtn) menu.classList.add('hidden');
    };
    document.addEventListener('click', onDocClick);
    startBtn.addEventListener('click', (e) => { e.stopPropagation(); menu.classList.toggle('hidden'); });

    // window manager
    this.wm = new WindowManager({ container: space, taskbarEl: center, onWindowEvent: ({ type }) => {
      // keep taskbar clock/footer fresh
      if (type === 'close') footer.textContent = `OceanOS ${this.kernel.version} · ${this.kernel.getTime()}`;
    }});
    this.kernel.windowManager = this.wm;

    // clock tick
    const tickClock = () => { clock.textContent = this.kernel.getTime() + '  ·  ' + this.kernel.getUptime(); };
    tickClock();
    this._clockInterval = setInterval(tickClock, 1000);

    // clicking desktop focuses nothing
    space.addEventListener('pointerdown', (e) => {
      if (e.target === space || e.target === icons || e.target.closest('.desktop-icons')) {
        // unfocus windows? keep as is for now
      }
    });
  }

  launch(appId) {
    const app = this.apps.find((a) => a.id === appId);
    if (!app) return null;
    const proc = this.kernel.spawn({ name: app.name, icon: app.icon });
    const content = app.create();
    const win = this.wm.createWindow({
      title: app.name,
      icon: app.icon,
      width: app.width,
      height: app.height,
      content,
      pid: proc.pid,
      onCloseExtra: () => { this.kernel.kill(proc.pid); },
    });
    proc.windowId = win.id;
    return win;
  }
}
