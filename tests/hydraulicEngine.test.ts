import { describe, expect, it } from 'vitest';
import {
  computeHydraulicSnapshot,
  DEFAULT_CONTROLS,
} from '../src/simulation/hydraulicEngine';

describe('End-to-End Hydraulic & Disinfection Simulation Engine', () => {
  it('delivers 4,000 L/s nominal capacity with 8 KSB duty pumps at 50 Hz and 100% valve', () => {
    const snap = computeHydraulicSnapshot(DEFAULT_CONTROLS, 0);
    expect(snap.capturedIntakeLps).toBe(4000);
    expect(snap.mainActivePumps).toBe(8);
    expect(snap.mainStandbyPumps).toBe(1);
    expect(snap.pumpShaftRpm).toBe(1480);
    expect(snap.panelCurrentAmp).toBeLessThan(1000);
    expect(snap.panelCurrentAmp).toBeGreaterThan(750);
    expect(snap.totalDeliveredLps).toBe(4000);
    expect(snap.terminalResidualCl2MgL).toBeGreaterThanOrEqual(0.2);
  });

  it('obeys pump affinity scaling when VFD frequency and active pumps are reduced', () => {
    const full = computeHydraulicSnapshot(DEFAULT_CONTROLS, 0);
    const reduced = computeHydraulicSnapshot(
      {
        ...DEFAULT_CONTROLS,
        mainDutyPumps: 4,
        vfdFrequencyHz: 40,
      },
      0
    );
    expect(reduced.capturedIntakeLps).toBeLessThan(full.capturedIntakeLps);
    expect(reduced.mainDischargeBar).toBeLessThan(full.mainDischargeBar);
    expect(reduced.mainPowerMw).toBeLessThan(full.mainPowerMw);
    expect(reduced.overflowWeirLps).toBeGreaterThan(full.overflowWeirLps);
  });

  it('activates Surge Vessel negative & positive wave damping during Water Hammer scenario', () => {
    const negativeWave = computeHydraulicSnapshot(
      { ...DEFAULT_CONTROLS, scenario: 'water-hammer' },
      1.5 // t = 1.5/12 = 0.125 -> negative expansion phase
    );
    expect(negativeWave.transientWaveDeltaBar).toBeLessThan(0);
    expect(negativeWave.surgeStateLabel).toBe('EKSPANSI ANTI-VAKUM');

    const positiveSurge = computeHydraulicSnapshot(
      { ...DEFAULT_CONTROLS, scenario: 'water-hammer' },
      3.7 // positive surge peak phase
    );
    expect(positiveSurge.transientWaveDeltaBar).toBeGreaterThan(0);
    expect(positiveSurge.surgeWaterFillPct).toBeGreaterThan(55);
  });
});
