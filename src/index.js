/**
 * OceanOS — entry point. Boots kernel + desktop.
 */

import { Kernel } from './kernel/Kernel.js';
import { Desktop } from './desktop/Desktop.js';
import './styles/main.css';

const kernel = new Kernel({ version: '1.1.0', use24h: false });
const root = document.getElementById('root');

if (!root) {
  throw new Error('OceanOS: missing #root element');
}

const desktop = new Desktop(kernel, root);
kernel.boot();
desktop.boot();

// Expose for debugging in console
window.OceanOS = { kernel, desktop };
