import './styles.css';
import { initAppShell } from './ui/appShell';
import {
  createUmbulanWorldController,
  type UmbulanWorldController,
} from './world/umbulanWorldController';

function bootstrapApplication(): void {
  const canvas = document.getElementById(
    'umbulan-3d-canvas'
  ) as HTMLCanvasElement | null;
  if (!canvas) return;

  let world: UmbulanWorldController | null = null;
  const shell = initAppShell(() => world);

  try {
    world = createUmbulanWorldController(canvas, shell.getLatestSnapshot(), {
      onSelectNode: (nodeId) => shell.onNodeSelectedFrom3D(nodeId),
      onHoverNode: (nodeId) => shell.onNodeHoveredFrom3D(nodeId),
      onPinsProjected: (pins) => shell.updateProjectedPins(pins),
      onTourStateChange: (running) => shell.onTourStateChanged(running),
      onStatsSample: (stats) => shell.updatePerfStats(stats),
    });
  } catch (err) {
    console.error('WebGL 3D Initialization failed:', err);
    const stage = document.getElementById('viewport-stage');
    if (stage) {
      const banner = document.createElement('div');
      banner.style.cssText =
        'position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:24px;text-align:center;color:#bae6fd;font-size:14px;';
      banner.textContent =
        'Perangkat/browser ini tidak mengaktifkan konteks WebGL 3D. Gunakan panel Inspeksi Komponen, Simulator Hidraulik, dan Direktori 18 Rumah Meter di layar.';
      stage.appendChild(banner);
    }
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrapApplication);
} else {
  bootstrapApplication();
}
