import { describe, expect, it } from 'vitest';
import { buildRtuMatrix, calculateStationTelemetry } from '../src/scadaSimulation';

describe('Schneider Electric PLC & SCADA telemetry simulation', () => {
  it('computes Umbulan main station nominal telemetry for 8 duty units (4.000 L/s)', () => {
    const t = calculateStationTelemetry({
      stationId: 'umbulan',
      activeUnits: 8,
      frequencyHz: 50,
      valveOpenPercent: 100,
    });

    expect(t.stationId).toBe('umbulan');
    expect(t.totalUnits).toBe(9);
    expect(t.activeUnits).toBe(8);
    expect(t.standbyUnits).toBe(1);
    expect(t.flowLps).toBe(4000);
    expect(t.currentPerPanelA).toBeGreaterThan(700);
    expect(t.currentPerPanelA).toBeLessThanOrEqual(1000);
    expect(t.voltageV).toBe(380);
    expect(t.powerPerUnitKw).toBe(450);
    expect(t.pressureBar).toBeGreaterThan(5);
    expect(t.surgeTankDampingStatus).toBe('SIAGA AKTIF');
    expect(t.waterQuality.ph).toBeGreaterThanOrEqual(6.5);
    expect(t.waterQuality.ph).toBeLessThanOrEqual(8.5);
    expect(t.waterQuality.turbidityNtu).toBeLessThan(2);
    expect(t.waterQuality.tdsPpm).toBeGreaterThan(50);
  });

  it('computes Booster station telemetry for 5 units x 250 L/s capacity', () => {
    const t = calculateStationTelemetry({
      stationId: 'booster',
      activeUnits: 4,
      frequencyHz: 50,
      valveOpenPercent: 100,
    });

    expect(t.stationId).toBe('booster');
    expect(t.totalUnits).toBe(5);
    expect(t.activeUnits).toBe(4);
    expect(t.standbyUnits).toBe(1);
    expect(t.flowLps).toBe(1000);
    expect(t.currentPerPanelA).toBeLessThanOrEqual(1000);
    expect(t.voltageV).toBe(380);
    expect(t.powerPerUnitKw).toBe(450);
  });

  it('clamps unit count, VFD frequency, and motorized valve opening cleanly', () => {
    const clampedHigh = calculateStationTelemetry({
      stationId: 'booster',
      activeUnits: 99,
      frequencyHz: 80,
      valveOpenPercent: 150,
    });
    expect(clampedHigh.activeUnits).toBe(5);
    expect(clampedHigh.frequencyHz).toBe(50);
    expect(clampedHigh.valveOpenPercent).toBe(100);

    const clampedZero = calculateStationTelemetry({
      stationId: 'umbulan',
      activeUnits: -2,
      frequencyHz: 10,
      valveOpenPercent: 0,
    });
    expect(clampedZero.activeUnits).toBe(0);
    expect(clampedZero.flowLps).toBe(0);
    expect(clampedZero.currentPerPanelA).toBe(0);
  });

  it('builds 18-node RTU telemetry matrix synchronized to pipeline progress KM', () => {
    const matrix = buildRtuMatrix(40.1);
    expect(matrix).toHaveLength(18);
    expect(matrix[0].code).toBe('RM_01');
    expect(matrix[0].flowReached).toBe(true);
    expect(matrix[7].code).toBe('RM_08');
    expect(matrix[7].flowReached).toBe(true);
    expect(matrix[17].code).toBe('RM_18');
    expect(matrix[17].flowReached).toBe(false);
    expect(matrix.every((n) => n.rtuStatus === 'ONLINE')).toBe(true);
  });
});
