import { describe, expect, it } from 'vitest';
import {
  DEMO_SCENARIOS,
  evaluateDemoFrame,
  projectWorldToScreen,
  type DemoId,
} from '../src/operationalDemos';

describe('Operational Digital Twin Lab demo scenarios & 3D hotspot projection', () => {
  it('defines the 4 operational scenarios matching Kinematics Lab structure', () => {
    const ids = DEMO_SCENARIOS.map((d) => d.id);
    expect(ids).toEqual(['free', 'startup', 'surge-hammer', 'tour']);
  });

  it('ramps pump units, VFD Hz, and valve opening smoothly during Start-Up 4.000 L/s demo', () => {
    const start = evaluateDemoFrame('startup', 0, 'umbulan');
    const end = evaluateDemoFrame('startup', 1, 'umbulan');

    expect(start.activeUnits).toBeLessThan(end.activeUnits);
    expect(start.frequencyHz).toBeLessThan(end.frequencyHz);
    expect(start.valveOpenPercent).toBeLessThan(end.valveOpenPercent);
    expect(end.activeUnits).toBe(8);
    expect(end.frequencyHz).toBe(50);
    expect(end.valveOpenPercent).toBe(100);
    expect(end.telemetry.flowLps).toBe(4000);
    expect(end.telemetry.currentPerPanelA).toBeLessThanOrEqual(1000);
  });

  it('models Surge Tank transient damping during Surge Protection (Water Hammer) demo', () => {
    const peakTransient = evaluateDemoFrame('surge-hammer', 0.45, 'umbulan');
    const settled = evaluateDemoFrame('surge-hammer', 0.95, 'umbulan');

    expect(peakTransient.surgeAbsorptionPercent).toBeGreaterThan(50);
    expect(peakTransient.statusMessage).toMatch(/Surge Tank/i);
    expect(settled.surgeAbsorptionPercent).toBeLessThan(peakTransient.surgeAbsorptionPercent);
  });

  it('transitions camera focus checkpoints smoothly during Camera Tour demo', () => {
    const phases = [0.1, 0.35, 0.65, 0.9].map(
      (p) => evaluateDemoFrame('tour', p, 'booster').cameraTargetFocus
    );
    expect(new Set(phases).size).toBeGreaterThanOrEqual(3);
  });

  it('projects normalized 3D coordinates into viewport percentages and hides behind-camera points', () => {
    const visible = projectWorldToScreen({ ndcX: 0, ndcY: 0, ndcZ: 0.5, width: 1000, height: 600 });
    expect(visible.visible).toBe(true);
    expect(visible.x).toBe(500);
    expect(visible.y).toBe(300);

    const behindCamera = projectWorldToScreen({
      ndcX: 0,
      ndcY: 0,
      ndcZ: 1.2,
      width: 1000,
      height: 600,
    });
    expect(behindCamera.visible).toBe(false);
  });

  it('keeps manual configuration intact when demo mode is free', () => {
    const manual = evaluateDemoFrame('free' satisfies DemoId, 0.5, 'booster', {
      activeUnits: 3,
      frequencyHz: 44,
      valveOpenPercent: 80,
    });
    expect(manual.activeUnits).toBe(3);
    expect(manual.frequencyHz).toBe(44);
    expect(manual.valveOpenPercent).toBe(80);
  });
});
