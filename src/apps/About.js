/**
 * About / System app.
 */

export function createAboutContent(kernel) {
  const wrap = document.createElement('div');
  wrap.style.display = 'flex';
  wrap.style.flexDirection = 'column';
  wrap.style.gap = '14px';

  const hero = document.createElement('div');
  hero.style.cssText = 'background:var(--md-primary-container);color:var(--md-on-primary-container);border-radius:16px;padding:18px 16px;';
  hero.innerHTML = `
    <div style="font-size:22px;font-weight:300;letter-spacing:-.5px;">Ocean<span style="font-weight:700;">OS</span> <span style="font-size:12px;opacity:.8;vertical-align:middle;border:1px solid currentColor;border-radius:999px;padding:2px 8px;margin-left:6px;">revival</span></div>
    <div style="font-size:12px;opacity:.85;margin-top:6px;">A Material 3 web-based operating system — window manager, filesystem, and demo apps. Vanilla JS + Vite.</div>
    <div style="margin-top:10px;display:flex;gap:8px;">
      <a href="https://github.com/spacedouut/OceanOS" target="_blank" rel="noopener" class="btn primary" style="text-decoration:none;display:inline-flex;align-items:center;">View on GitHub</a>
    </div>`;

  const grid = document.createElement('div');
  grid.className = 'about-grid';

  const sysCard = document.createElement('div'); sysCard.className = 'about-card';
  sysCard.innerHTML = `<h4>System</h4>
    <div class="kv"><span>Version</span><span>${kernel.version}</span></div>
    <div class="kv"><span>Kernel</span><span>booted</span></div>
    <div class="kv"><span>Uptime</span><span class="js-uptime">${kernel.getUptime()}</span></div>
    <div class="kv"><span>Time</span><span class="js-time">${kernel.getTime()}</span></div>
    <div class="kv"><span>Processes</span><span class="js-procs">${kernel.listProcesses().length}</span></div>`;

  const fsCard = document.createElement('div'); fsCard.className = 'about-card';
  const countFiles = (dir) => {
    let f = 0, d = 0;
    for (const v of Object.values(dir.children)) {
      if (v.type === 'file') f++; else { d++; const sub = countFiles(v); f += sub.f; d += sub.d; }
    }
    return { f, d };
  };
  const stats = countFiles(kernel.fs.root);
  fsCard.innerHTML = `<h4>Filesystem</h4>
    <div class="kv"><span>Files</span><span>${stats.f}</span></div>
    <div class="kv"><span>Folders</span><span>${stats.d}</span></div>
    <div class="kv"><span>Storage</span><span>localStorage</span></div>
    <div class="kv"><span>Root</span><span>/</span></div>`;

  const featCard = document.createElement('div'); featCard.className = 'about-card'; featCard.style.gridColumn = '1 / -1';
  featCard.innerHTML = `<h4>What's new in this revival</h4>
    <ul style="margin:6px 0 0 18px; font-size:13px; line-height:1.6;">
      <li>Proper window manager — drag (pointer events), resize, focus/z-index, minimize/maximize/close</li>
      <li>In-memory filesystem with <code>localStorage</code> persistence — ls, cat, mkdir, rm, echo &gt; file</li>
      <li>Material 3 desktop — taskbar, start menu, desktop icons, boot sequence</li>
      <li>Demo apps: Terminal, Files, Text Editor, and this About panel</li>
      <li>Clean ES modules, no framework bloat — still Vite for dev/build</li>
    </ul>`;

  grid.append(sysCard, fsCard, featCard);
  wrap.append(hero, grid);

  // live tick
  const tick = () => {
    const t = wrap.querySelector('.js-time');
    const u = wrap.querySelector('.js-uptime');
    const p = wrap.querySelector('.js-procs');
    if (t) t.textContent = kernel.getTime();
    if (u) u.textContent = kernel.getUptime();
    if (p) p.textContent = String(kernel.listProcesses().length);
  };
  const id = setInterval(tick, 1000);
  // stop when removed
  const obs = new MutationObserver(() => { if (!wrap.isConnected) { clearInterval(id); obs.disconnect(); } });
  obs.observe(document.body, { childList: true, subtree: true });

  return wrap;
}
