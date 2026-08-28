# OceanOS 🌊

> A Material 3 web-based operating system — window manager, filesystem, and desktop apps in vanilla JS + Vite.

OceanOS was a cozy web OS that got hollowed out to stubs in late 2024, leaving behind only a beautiful Material 3 CSS foundation. This revival brings it back to life: draggable windows, an in-memory filesystem that persists to `localStorage`, and a desktop you can actually use.

![OceanOS desktop — windows, taskbar, and start menu](https://via.placeholder.com/900x520?text=OceanOS+desktop+preview)

## Features

- **Window manager** — drag with pointer events, resize (SE/E/S handles), focus & z-index stacking, minimize / maximize / close, constrained to viewport.
- **Filesystem** — in-memory tree (`/home`, etc.) with `localStorage` persistence. Full `listDir`/`exists`/`read`/`write`/`delete`/`rename`/`mkdir`.
- **Desktop** — boot screen with loading states, taskbar with running apps, start menu, and desktop icons (double-click to launch).
- **Apps**
  - **Terminal** — `help`, `ls`, `cd`, `pwd`, `cat`, `echo … > file`, `mkdir`, `rm`, `clear`, `time`, `uname`
  - **Files** — browse `/home`, open previews, create files/folders, delete (right-click), path bar
  - **Text Editor** — open any file by path, edit, save (`Ctrl+S`), new file
  - **About** — system info, uptime, filesystem stats, and revival notes
- **Material 3** — keeps the original `src/styles/main.css` design system; adds focused window states, taskbar, start menu, and boot styling.
- **Lightweight** — vanilla JS (ES modules), no framework runtime. Vite for dev/build. ~30 kB built.

## Quick start

```bash
npm install
npm run dev     # http://localhost:5173
npm run build   # production build → dist/
npm run preview # serve the build
```

## Project structure

```
src/
  index.js                 # boot: Kernel + Desktop
  Kernel.js / Process.js   # legacy re-exports
  kernel/
    Kernel.js              # process table, boot(), time, uptime
    Process.js             # pid, state (running/sleeping/zombie)
    FileSystem.js          # in-memory FS + localStorage sync
  wm/
    Window.js              # window component (drag/resize/focus)
    WindowManager.js       # create/focus/stack + taskbar sync
  desktop/
    Desktop.js             # boot screen, desktop, taskbar, start menu, icons
  apps/
    Terminal.js
    FileExplorer.js
    TextEditor.js
    About.js
  styles/main.css          # Material 3 system (original + revival additions)
  utils/MaterialColors.js  # M3 color generator (kept)
```

## Filesystem notes

- Root is `/`. Default seed: `/home/welcome.txt`, `/home/about.md`.
- Writes auto-persist to `localStorage` key `***`; cleared only if you clear site data.
- Try in Terminal: `echo "hello ocean" > /home/note.txt && cat /home/note.txt && ls /home`

## Tech

- Vanilla JS + Vite 5. React 18 is still in `package.json` for compatibility but not used at runtime.
- Pointer events for drag/resize (no jQuery, no `on*` inline handlers).
- No extra dependencies.

## License

MIT — see [LICENSE](LICENSE).
