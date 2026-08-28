/**
 * OceanOS Kernel — process table, boot lifecycle, time, and coordination.
 */

import { Process } from './Process.js';
import { FileSystem } from './FileSystem.js';

export class Kernel {
  constructor({ version = '1.0.0', use24h = false } = {}) {
    this.version = version;
    this.use24h = use24h;
    this.processes = new Map(); // pid -> Process
    this._nextPid = 1;
    this.fs = new FileSystem();
    this.booted = false;
    this.bootTime = null;
    // Will be injected by the shell
    this.windowManager = null;
    this.desktop = null;
  }

  boot({ windowManager, desktop } = {}) {
    if (this.booted) return;
    this.windowManager = windowManager ?? null;
    this.desktop = desktop ?? null;
    this.bootTime = Date.now();
    this.booted = true;
  }

  // ---- process management ----

  spawn({ name, icon, entry, args } = {}) {
    const pid = this._allocPid();
    const proc = new Process(pid, { name, icon, entry, args });
    this.processes.set(pid, proc);
    return proc;
  }

  kill(pid) {
    const proc = this.processes.get(pid);
    if (!proc) return false;
    proc.kill();
    // ask window manager to close associated window
    if (proc.windowId && this.windowManager) {
      this.windowManager.closeWindow(proc.windowId);
    }
    this.processes.delete(pid);
    return true;
  }

  getProcess(pid) { return this.processes.get(pid) ?? null; }
  listProcesses() { return [...this.processes.values()]; }

  _allocPid() {
    // find first free pid (handle wrap)
    while (this.processes.has(this._nextPid)) {
      this._nextPid = (this._nextPid % 32767) + 1;
    }
    return this._nextPid++;
  }

  // ---- time ----

  getTime() {
    const now = new Date();
    let h = now.getHours();
    const m = String(now.getMinutes()).padStart(2, '0');
    if (this.use24h) {
      return `${String(h).padStart(2, '0')}:${m}`;
    }
    const period = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return `${String(h).padStart(2, '0')}:${m} ${period}`;
  }

  getUptime() {
    if (!this.bootTime) return '—';
    const s = Math.floor((Date.now() - this.bootTime) / 1000);
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    if (h > 0) return `${h}h ${m}m ${sec}s`;
    if (m > 0) return `${m}m ${sec}s`;
    return `${sec}s`;
  }
}
