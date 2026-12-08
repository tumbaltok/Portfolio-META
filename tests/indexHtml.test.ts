import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const htmlPath = resolve(__dirname, '../index.html');
const html = readFileSync(htmlPath, 'utf-8');
const doc = new DOMParser().parseFromString(html, 'text/html');

describe('index.html structural integrity, preserved content, and 3D upgrades', () => {
  it('preserves all core navigation, sections, and 18 Rumah Meter nodes', () => {
    expect(doc.getElementById('main-navbar')).not.toBeNull();
    expect(doc.getElementById('mobile-drawer')).not.toBeNull();
    expect(doc.getElementById('jalur-pipa')).not.toBeNull();
    expect(doc.getElementById('about-kami')).not.toBeNull();
    expect(doc.getElementById('titik-distribusi')).not.toBeNull();
    expect(doc.getElementById('hilir-reservoir')).not.toBeNull();
    expect(doc.getElementById('toast-container')).not.toBeNull();

    for (let i = 1; i <= 18; i++) {
      expect(doc.getElementById(`station-node-${i}`)).not.toBeNull();
    }
  });

  it('preserves all existing facility image references', () => {
    const expectedImages = [
      'images/iconfav.png',
      'images/spam_umbulan_facility.jpg',
      'images/uji.jpeg',
      'images/tbm.jpeg',
      'images/pdam.webp',
      'images/booster.jpeg',
      'images/umbulan.jpg',
    ];
    for (const imgPath of expectedImages) {
      expect(html).toContain(imgPath);
    }
  });

  it('contains interactive 3D hero canvas, 2D fallback container, and SCADA/Pump/PLC section', () => {
    expect(doc.getElementById('hero-3d-canvas')).not.toBeNull();
    expect(doc.getElementById('hero-2d-fallback')).not.toBeNull();
    expect(doc.getElementById('sistem-scada')).not.toBeNull();

    expect(html).toContain('Schneider Electric');
    expect(html).toMatch(/1\.000\s*A|1000\s*A/i);
    expect(html).toContain('450 kW');
    expect(html).toContain('380 V');
    expect(html).toContain('500 L/s');
    expect(html).toContain('250 L/s');
    expect(html).toContain('Surge Tank');
    expect(html).toMatch(/Baja Karbon|Carbon Steel/i);
  });

  it('marks cards for 3D tilt and includes scroll depth attributes', () => {
    const tiltCards = doc.querySelectorAll('[data-tilt]');
    const depthLayers = doc.querySelectorAll('[data-depth]');
    expect(tiltCards.length).toBeGreaterThanOrEqual(20);
    expect(depthLayers.length).toBeGreaterThanOrEqual(3);
  });

  it('contains Kinematics-Lab-style Operational 3D Workcell UI controls and X-Ray mode', () => {
    expect(doc.getElementById('workcell-3d-canvas')).not.toBeNull();
    expect(doc.getElementById('workcell-2d-fallback')).not.toBeNull();
    expect(doc.getElementById('workcell-hotspots')).not.toBeNull();
    expect(doc.getElementById('btn-xray-toggle')).not.toBeNull();
    expect(doc.getElementById('btn-workcell-reframe')).not.toBeNull();
    expect(doc.getElementById('btn-demo-play')).not.toBeNull();
    expect(doc.getElementById('demo-timeline')).not.toBeNull();
    expect(doc.getElementById('demo-speed-select')).not.toBeNull();

    for (const id of ['free', 'startup', 'surge-hammer', 'tour']) {
      expect(doc.querySelector(`[data-demo-id="${id}"]`)).not.toBeNull();
    }
  });
});
