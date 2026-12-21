// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { initAppShell } from '../src/ui/appShell';

describe('Interactive 3D HUD & Component Inspector UI Integration', () => {
  beforeEach(() => {
    const html = readFileSync(resolve(__dirname, '../index.html'), 'utf-8');
    document.documentElement.innerHTML = html;
  });

  it('renders 15 projected 3D pins, 15 ribbon pills, and updates inspector & simulator KPIs', () => {
    const flownNodes: string[] = [];
    const fakeWorld = {
      budget: {} as never,
      flyToOverview: () => {},
      flyToStage: () => {},
      flyToNode: (id: string) => flownNodes.push(id),
      setCutawayMode: () => {},
      setFlowVisible: () => {},
      setGuidedTour: () => {},
      syncHydraulicSnapshot: () => {},
      dispose: () => {},
    };

    const shell = initAppShell(() => fakeWorld);

    // Both left & right docks start closed on initial web access
    expect(
      document.getElementById('dock-left')?.classList.contains('is-collapsed')
    ).toBe(true);
    expect(
      document.getElementById('dock-right')?.classList.contains('is-collapsed')
    ).toBe(true);

    expect(document.querySelectorAll('.pin-marker')).toHaveLength(15);
    expect(document.querySelectorAll('.ribbon-pill')).toHaveLength(15);
    expect(document.getElementById('kpi-intake-flow')?.textContent).toContain('4.000');

    // Step to next inspection node (HL-02 Trash Rack) opens the right specification sheet
    document.getElementById('btn-next-node')?.click();
    expect(
      document.getElementById('dock-right')?.classList.contains('is-collapsed')
    ).toBe(false);
    expect(flownNodes).toContain('trash-rack');
    expect(document.getElementById('inspector-title')?.textContent).toContain(
      'Trash Rack'
    );

    // Open 18 Rumah Meter modal and verify 18 stations render
    document.getElementById('btn-open-rm-modal')?.click();
    expect(document.querySelectorAll('[data-rm-tile]')).toHaveLength(18);

    shell.dispose();
  });
});
