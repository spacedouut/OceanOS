/**
 * Terminal app — talks to FileSystem; supports common commands.
 */

export function createTerminalContent(kernel) {
  const wrap = document.createElement('div');
  wrap.className = 'terminal';
  const out = document.createElement('div');
  out.className = 'terminal-output';
  const inputRow = document.createElement('div');
  inputRow.className = 'terminal-input-row';
  inputRow.innerHTML = `<span class="terminal-prompt">❯</span>`;
  const input = document.createElement('input');
  input.className = 'terminal-input';
  input.placeholder = 'Type help for commands…';
  inputRow.appendChild(input);
  wrap.append(out, inputRow);

  let cwd = '/home';

  const print = (text = '', cls = '') => {
    const line = document.createElement('div');
    line.className = 'terminal-line ' + cls;
    line.textContent = text;
    out.appendChild(line);
    out.scrollTop = out.scrollHeight;
  };

  const printPrompt = (cmd) => print(`${cwd} ❯ ${cmd}`, '');

  const help = `Commands:
  help              — show this help
  pwd               — print working directory
  ls [path]         — list directory
  cd <path>         — change directory
  cat <file>        — print file
  echo <text> > <file>  — write file (also: echo hi > /home/note.txt)
  mkdir <dir>       — create directory
  rm <path>         — delete file/dir
  clear             — clear screen
  time              — kernel time
  uname             — system info`;

  const resolvePath = (p) => {
    if (!p) return cwd;
    if (p.startsWith('/')) return p;
    return (cwd.replace(/\/$/, '') + '/' + p).replace(/\/+/g, '/');
  };

  const run = (raw) => {
    const cmd = raw.trim();
    if (!cmd) return;
    printPrompt(cmd);

    // echo with redirect: echo foo > /path
    const echoMatch = cmd.match(/^echo\s+(.*?)\s*>\s*(\S+)\s*$/);
    if (echoMatch) {
      const [, text, dest] = echoMatch;
      try { kernel.fs.writeFile(resolvePath(dest), text); print(`Wrote ${dest}`); } catch (e) { print(e.message); }
      return;
    }

    const parts = cmd.split(/\s+/);
    const [base, ...args] = parts;

    try {
      switch (base) {
        case 'help': print(help); break;
        case 'pwd': print(cwd); break;
        case 'clear': out.textContent = ''; break;
        case 'time': print(kernel.getTime() + '  ·  up ' + kernel.getUptime()); break;
        case 'uname': print(`OceanOS ${kernel.version}  ·  WebKit/Vite  ·  pid$$`); break;
        case 'ls': {
          const target = resolvePath(args[0] || cwd);
          const entries = kernel.fs.listDir(target);
          if (entries.length === 0) print('(empty)');
          else for (const e of entries) print(`${e.type === 'dir' ? '📁' : '📄'}  ${e.name}${e.type === 'dir' ? '/' : ''}`);
          break;
        }
        case 'cd': {
          if (!args[0]) { cwd = '/home'; print(cwd); break; }
          const t = resolvePath(args[0]);
          const st = kernel.fs.stat(t);
          if (!st) throw new Error(`No such file or directory: ${args[0]}`);
          if (st.type !== 'dir') throw new Error(`Not a directory: ${args[0]}`);
          cwd = t; print(cwd); break;
        }
        case 'cat': {
          if (!args[0]) throw new Error('Usage: cat <file>');
          print(kernel.fs.readFile(resolvePath(args[0]))); break;
        }
        case 'mkdir': {
          if (!args[0]) throw new Error('Usage: mkdir <dir>');
          kernel.fs.mkdir(resolvePath(args[0])); print(`Created ${args[0]}/`); break;
        }
        case 'rm': {
          if (!args[0]) throw new Error('Usage: rm <path>');
          kernel.fs.delete(resolvePath(args[0])); print(`Removed ${args[0]}`); break;
        }
        case 'echo': {
          // without redirect, just print
          print(args.join(' ')); break;
        }
        default: print(`Unknown command: ${base}  (try help)`);
      }
    } catch (e) {
      print(e.message);
    }
  };

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { const v = input.value; input.value = ''; run(v); }
  });

  // welcome
  print('OceanOS Terminal — type help');
  print(`cwd: ${cwd}`);
  print('');

  // focus input when window is focused
  queueMicrotask(() => input.focus());
  wrap.addEventListener('click', () => input.focus());

  return wrap;
}
