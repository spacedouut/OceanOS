/**
 * OceanOS FileSystem — in-memory tree with localStorage persistence.
 * Supports files + directories, path resolution, and serialization.
 */

class FsNode {
  constructor(name, type) {
    this.name = name;
    this.type = type; // 'file' | 'dir'
    this.createdAt = Date.now();
    this.modifiedAt = Date.now();
  }
}

class FsFile extends FsNode {
  constructor(name, content = '') {
    super(name, 'file');
    this.content = content;
  }
}

class FsDir extends FsNode {
  constructor(name) {
    super(name, 'dir');
    this.children = Object.create(null);
  }
}

export class FileSystem {
  static STORAGE_KEY = '***';

  constructor() {
    this.root = new FsDir('');
    this._ensureDefaults();
    this._load();
  }

  // ---- path helpers ----

  _normalize(path) {
    if (!path || path === '/') return '/';
    // collapse //, resolve . and ..
    const parts = path.split('/').filter(Boolean);
    const stack = [];
    for (const p of parts) {
      if (p === '.') continue;
      if (p === '..') stack.pop();
      else stack.push(p);
    }
    return '/' + stack.join('/');
  }

  _split(path) {
    const norm = this._normalize(path);
    if (norm === '/') return { dir: '/', name: '' };
    const idx = norm.lastIndexOf('/');
    return { dir: norm.slice(0, idx) || '/', name: norm.slice(idx + 1) };
  }

  _traverse(path, { createMissing = false } = {}) {
    const norm = this._normalize(path);
    if (norm === '/') return this.root;
    const parts = norm.split('/').filter(Boolean);
    let cur = this.root;
    for (const part of parts) {
      if (!(part in cur.children)) {
        if (!createMissing) return null;
        cur.children[part] = new FsDir(part);
      }
      cur = cur.children[part];
      if (cur.type !== 'dir') return null;
    }
    return cur;
  }

  // ---- public API ----

  exists(path) {
    const norm = this._normalize(path);
    if (norm === '/') return true;
    const { dir, name } = this._split(norm);
    const parent = this._traverse(dir);
    return !!(parent && name in parent.children);
  }

  stat(path) {
    const norm = this._normalize(path);
    if (norm === '/') return { type: 'dir', name: '', path: '/' };
    const { dir, name } = this._split(norm);
    const parent = this._traverse(dir);
    const node = parent?.children[name];
    if (!node) return null;
    return { type: node.type, name: node.name, path: norm, node };
  }

  mkdir(path) {
    const norm = this._normalize(path);
    if (norm === '/') return;
    const { dir, name } = this._split(norm);
    const parent = this._traverse(dir, { createMissing: true });
    if (name in parent.children) {
      if (parent.children[name].type === 'dir') return;
      throw new Error(`Not a directory: ${norm}`);
    }
    parent.children[name] = new FsDir(name);
    this._save();
  }

  writeFile(path, content = '') {
    const norm = this._normalize(path);
    const { dir, name } = this._split(norm);
    if (!name) throw new Error('Cannot write to root');
    const parent = this._traverse(dir, { createMissing: true });
    const existing = parent.children[name];
    if (existing && existing.type === 'dir') throw new Error(`Is a directory: ${norm}`);
    if (existing) {
      existing.content = content;
      existing.modifiedAt = Date.now();
    } else {
      parent.children[name] = new FsFile(name, content);
    }
    this._save();
  }

  readFile(path) {
    const norm = this._normalize(path);
    const { dir, name } = this._split(norm);
    const parent = this._traverse(dir);
    const node = parent?.children[name];
    if (!node) throw new Error(`File not found: ${norm}`);
    if (node.type !== 'file') throw new Error(`Is a directory: ${norm}`);
    return node.content;
  }

  delete(path) {
    const norm = this._normalize(path);
    if (norm === '/') throw new Error('Cannot delete root');
    const { dir, name } = this._split(norm);
    const parent = this._traverse(dir);
    if (!parent || !(name in parent.children)) throw new Error(`Not found: ${norm}`);
    delete parent.children[name];
    this._save();
  }

  listDir(path = '/') {
    const node = this._traverse(this._normalize(path));
    if (!node) throw new Error(`Directory not found: ${path}`);
    if (node.type !== 'dir') throw new Error(`Not a directory: ${path}`);
    return Object.values(node.children)
      .map((c) => ({ name: c.name, type: c.type, modifiedAt: c.modifiedAt }))
      .sort((a, b) => (a.type === b.type ? a.name.localeCompare(b.name) : a.type === 'dir' ? -1 : 1));
  }

  rename(oldPath, newPath) {
    const oldNorm = this._normalize(oldPath);
    const newNorm = this._normalize(newPath);
    const { dir: oldDir, name: oldName } = this._split(oldNorm);
    const { dir: newDir, name: newName } = this._split(newNorm);
    const oldParent = this._traverse(oldDir);
    const newParent = this._traverse(newDir, { createMissing: true });
    const node = oldParent?.children[oldName];
    if (!node) throw new Error(`Not found: ${oldNorm}`);
    if (newName in newParent.children) throw new Error(`Already exists: ${newNorm}`);
    delete oldParent.children[oldName];
    node.name = newName;
    node.modifiedAt = Date.now();
    newParent.children[newName] = node;
    this._save();
  }

  // ---- persistence ----

  _serializeDir(dir) {
    const out = {};
    for (const [name, node] of Object.entries(dir.children)) {
      if (node.type === 'file') out[name] = { __type: 'file', content: node.content, createdAt: node.createdAt, modifiedAt: node.modifiedAt };
      else out[name] = { __type: 'dir', children: this._serializeDir(node), createdAt: node.createdAt, modifiedAt: node.modifiedAt };
    }
    return out;
  }

  _deserializeDir(data, dir) {
    for (const [name, val] of Object.entries(data)) {
      if (val.__type === 'file') {
        const f = new FsFile(name, val.content);
        f.createdAt = val.createdAt; f.modifiedAt = val.modifiedAt;
        dir.children[name] = f;
      } else {
        const d = new FsDir(name);
        d.createdAt = val.createdAt; d.modifiedAt = val.modifiedAt;
        dir.children[name] = d;
        this._deserializeDir(val.children || {}, d);
      }
    }
  }

  _save() {
    try {
      const data = JSON.stringify(this._serializeDir(this.root));
      localStorage.setItem(FileSystem.STORAGE_KEY, data);
    } catch { /* quota / no storage */ }
  }

  _load() {
    try {
      const raw = localStorage.getItem(FileSystem.STORAGE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw);
      // merge: don't wipe defaults, overlay persisted on top
      // For now, replace children that were persisted; keep root
      this._deserializeDir(data, this.root);
    } catch { /* corrupt */ }
  }

  persist() { this._save(); }

  _ensureDefaults() {
    // Seed a friendly default tree if empty (will be overwritten by _load if persisted)
    const seed = () => {
      this.root.children['home'] = new FsDir('home');
      const home = this.root.children['home'];
      home.children['welcome.txt'] = new FsFile('welcome.txt',
        `Welcome to OceanOS 🌊\n\n` +
        `A web-based operating system — revived with Material 3.\n\n` +
        `Try the Terminal:\n  ls /home\n  cat /home/welcome.txt\n  echo "hello" > /home/note.txt\n  mkdir /home/projects\n\n` +
        `Files persist to localStorage. Have fun!\n`);
      home.children['about.md'] = new FsFile('about.md',
        `# OceanOS\n\nMaterial 3 web OS — window manager, in-memory filesystem, and demo apps.\nBuilt with vanilla JS + Vite.\n`);
      // Queue seed save after _load decides
      queueMicrotask(() => { try { if (!localStorage.getItem(FileSystem.STORAGE_KEY)) this._save(); } catch {} });
    };
    seed();
  }
}
