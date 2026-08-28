/**
 * OceanOS Process — lightweight process descriptor.
 */

export class Process {
  static STATES = { RUNNING: 'running', SLEEPING: 'sleeping', STOPPED: 'stopped', ZOMBIE: 'zombie' };

  constructor(pid, { name, icon, entry, args = {} } = {}) {
    this.pid = pid;
    this.name = name ?? `Process ${pid}`;
    this.icon = icon ?? '◇';
    this.entry = entry ?? null; // function or app descriptor
    this.args = args;
    this.state = Process.STATES.RUNNING;
    this.startedAt = Date.now();
    this.windowId = null; // associated window id if any
  }

  kill() {
    this.state = Process.STATES.ZOMBIE;
  }

  suspend() { this.state = Process.STATES.SLEEPING; }
  resume() { if (this.state === Process.STATES.SLEEPING) this.state = Process.STATES.RUNNING; }
}
