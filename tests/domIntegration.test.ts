import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { initScrollDepth } from '../src/depthScroll';
import { initNavigation, initPipeline } from '../src/pipeline';
import { initScadaDashboard } from '../src/scadaDashboard';
import { initTiltCards } from '../src/tilt3d';

const htmlPath = resolve(__dirname, '../index.html');
const fullHtml = readFileSync(htmlPath, 'utf-8');

describe('DOM integration across SCADA, 97 KM pipeline, 3D tilt, and depth scroll', () => {
  beforeEach(() => {
    const parsed = new DOMParser().parseFromString(fullHtml, 'text/html');
    document.body.innerHTML = parsed.body.innerHTML;
    // Remove module script tags inside jsdom body copy
    document.querySelectorAll('script').forEach((s) => s.remove());
  });

  it('initializes SCADA dashboard, switches between Umbulan (9x500) and Booster (5x250), and renders 18 RTU nodes', () => {
    initNavigation();
    initPipeline();
    initScadaDashboard();

    expect(document.getElementById('scada-flow')?.textContent).toContain('4.000');
    expect(document.querySelectorAll('#scada-rtu-grid button')).toHaveLength(18);

    const boosterBtn = document.getElementById('btn-station-booster');
    boosterBtn?.click();

    expect(document.getElementById('scada-station-title')?.textContent).toContain('Booster');
    expect(document.getElementById('scada-flow')?.textContent).toContain('1.000');

    const umbulanBtn = document.getElementById('btn-station-umbulan');
    umbulanBtn?.click();
    expect(document.getElementById('scada-flow')?.textContent).toContain('4.000');

    const surgeDemoBtn = document.querySelector<HTMLElement>('[data-demo-id="surge-hammer"]');
    surgeDemoBtn?.click();
    expect(document.getElementById('workcell-live-status')?.textContent).toMatch(/Valve|Surge/i);

    const xrayBtn = document.getElementById('btn-xray-toggle');
    expect(() => xrayBtn?.click()).not.toThrow();
  });

  it('exposes global window.filterRegion and filters Rumah Meter cards accurately', () => {
    initPipeline();
    window.filterRegion('pasuruan');

    const pasuruanNode = document.getElementById('station-node-1');
    const gresikNode = document.getElementById('station-node-18');
    expect(pasuruanNode?.style.display).toBe('flex');
    expect(gresikNode?.style.display).toBe('none');

    window.filterRegion('all');
    expect(gresikNode?.style.display).toBe('flex');
  });

  it('attaches 3D tilt and scroll reveal cleanly without throwing in jsdom', () => {
    expect(() => initTiltCards(false)).not.toThrow();
    expect(() => initScrollDepth(true)).not.toThrow();
    const revealed = document.querySelectorAll('[data-reveal].is-revealed');
    expect(revealed.length).toBeGreaterThanOrEqual(4);
  });
});
