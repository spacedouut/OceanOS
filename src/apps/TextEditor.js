/**
 * Text Editor — open/save files via FileSystem.
 */

export function createTextEditorContent(kernel, { path = '/home/welcome.txt' } = {}) {
  const wrap = document.createElement('div');
  wrap.style.display = 'flex';
  wrap.style.flexDirection = 'column';
  wrap.style.gap = '8px';

  const row = document.createElement('div');
  row.className = 'btn-row';
  const pathInput = document.createElement('input');
  pathInput.className = 'mono-input';
  pathInput.value = path;
  pathInput.placeholder = '/home/file.txt';
  pathInput.style.flex = '1';

  const openBtn = document.createElement('button'); openBtn.className = 'btn'; openBtn.textContent = 'Open';
  const saveBtn = document.createElement('button'); saveBtn.className = 'btn primary'; saveBtn.textContent = 'Save';
  const newBtn = document.createElement('button'); newBtn.className = 'btn'; newBtn.textContent = 'New';
  row.append(pathInput, openBtn, saveBtn, newBtn);

  const status = document.createElement('div');
  status.style.fontSize = '11px';
  status.style.color = 'var(--md-on-surface-variant)';
  status.textContent = ' ';

  const ta = document.createElement('textarea');
  ta.className = 'mono-textarea';
  ta.placeholder = 'Start typing…';
  ta.style.minHeight = '220px';

  wrap.append(row, status, ta);

  const load = () => {
    const p = pathInput.value.trim();
    if (!p) return;
    try {
      const content = kernel.fs.readFile(p);
      ta.value = content;
      status.textContent = `Loaded ${p} · ${content.length} chars`;
    } catch (e) {
      // new file — keep empty, show hint
      ta.value = '';
      status.textContent = `${e.message} — will create on save`;
    }
  };
  const save = () => {
    const p = pathInput.value.trim();
    if (!p) { status.textContent = 'Enter a path'; return; }
    try {
      kernel.fs.writeFile(p, ta.value);
      status.textContent = `Saved ${p} · ${ta.value.length} chars`;
    } catch (e) { status.textContent = e.message; }
  };

  openBtn.onclick = load;
  saveBtn.onclick = save;
  newBtn.onclick = () => { pathInput.value = '/home/untitled.txt'; ta.value = ''; status.textContent = 'New file — save to create'; ta.focus(); };
  pathInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') load(); });
  // keyboard save
  ta.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key === 's') { e.preventDefault(); save(); } });

  // initial load
  load();

  return wrap;
}
