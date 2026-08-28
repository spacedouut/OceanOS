/**
 * File Explorer — browse, create, read, delete; live with FileSystem.
 */

export function createFileExplorerContent(kernel, { initialPath = '/home' } = {}) {
  const wrap = document.createElement('div');
  wrap.className = 'file-explorer';

  const toolbar = document.createElement('div');
  toolbar.className = 'file-toolbar';
  const pathEl = document.createElement('div');
  pathEl.className = 'file-path';
  const upBtn = document.createElement('button'); upBtn.className = 'btn'; upBtn.textContent = '↑ Up';
  const newFileBtn = document.createElement('button'); newFileBtn.className = 'btn'; newFileBtn.textContent = '+ File';
  const newDirBtn = document.createElement('button'); newDirBtn.className = 'btn'; newDirBtn.textContent = '+ Folder';
  toolbar.append(upBtn, pathEl, newFileBtn, newDirBtn);

  const list = document.createElement('div'); list.className = 'file-list';
  const preview = document.createElement('div');
  preview.style.cssText = 'margin-top:8px;';

  wrap.append(toolbar, list, preview);

  let cwd = initialPath;

  const render = () => {
    pathEl.textContent = cwd;
    list.textContent = '';
    preview.textContent = '';
    let entries;
    try { entries = kernel.fs.listDir(cwd); } catch (e) { const err = document.createElement('div'); err.textContent = e.message; err.style.color = 'var(--md-error)'; list.appendChild(err); return; }
    if (entries.length === 0) {
      const empty = document.createElement('div'); empty.textContent = 'Empty folder'; empty.style.color = 'var(--md-on-surface-variant)'; empty.style.padding = '8px'; list.appendChild(empty);
    }
    for (const e of entries) {
      const row = document.createElement('div'); row.className = 'file-row';
      row.innerHTML = `<span>${e.type === 'dir' ? '📁' : '📄'}</span><span class="fname">${e.name}${e.type === 'dir' ? '/' : ''}</span><span class="ftype">${e.type}</span>`;
      row.addEventListener('click', () => {
        if (e.type === 'dir') { cwd = (cwd.replace(/\/$/, '') + '/' + e.name); render(); }
        else {
          const full = (cwd.replace(/\/$/, '') + '/' + e.name);
          try {
            const content = kernel.fs.readFile(full);
            preview.innerHTML = '';
            const title = document.createElement('div'); title.textContent = e.name; title.style.fontWeight = '600'; title.style.marginBottom = '6px';
            const pre = document.createElement('pre'); pre.textContent = content; pre.style.cssText = 'white-space:pre-wrap;word-break:break-word;background:var(--md-surface-variant);padding:10px;border-radius:10px;font-size:12px;';
            const del = document.createElement('button'); del.className = 'btn'; del.textContent = 'Delete'; del.style.marginTop = '8px';
            del.onclick = () => { kernel.fs.delete(full); render(); };
            preview.append(title, pre, del);
          } catch (err) { preview.textContent = err.message; }
        }
      });
      // right-click delete
      row.addEventListener('contextmenu', (ev) => {
        ev.preventDefault();
        const full = (cwd.replace(/\/$/, '') + '/' + e.name);
        if (confirm(`Delete ${full}?`)) { try { kernel.fs.delete(full); render(); } catch (err) { alert(err.message); } }
      });
      list.appendChild(row);
    }
  };

  upBtn.onclick = () => {
    if (cwd === '/') return;
    cwd = cwd.split('/').slice(0, -1).join('/') || '/';
    render();
  };
  newFileBtn.onclick = () => {
    const name = prompt('File name (e.g. note.txt):');
    if (!name) return;
    const content = prompt('Initial content (optional):') ?? '';
    try { kernel.fs.writeFile((cwd.replace(/\/$/, '') + '/' + name), content); render(); } catch (e) { alert(e.message); }
  };
  newDirBtn.onclick = () => {
    const name = prompt('Folder name:');
    if (!name) return;
    try { kernel.fs.mkdir((cwd.replace(/\/$/, '') + '/' + name)); render(); } catch (e) { alert(e.message); }
  };

  render();
  return wrap;
}
