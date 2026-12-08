import { describe, expect, it } from 'vitest';
import {
  AUTOMATION_SYSTEM,
  BOOSTER_STATION,
  MAIN_STATION,
  PIPELINE_INFRASTRUCTURE,
  RUMAH_METER_STATIONS,
} from '../src/data/metaSpecs';

describe('PT. META Adhya Tirta Umbulan engineering specifications', () => {
  it('defines accurate Main Pumping Station (Umbulan) specifications', () => {
    expect(MAIN_STATION.id).toBe('umbulan');
    expect(MAIN_STATION.unitCount).toBe(9);
    expect(MAIN_STATION.unitFlowLps).toBe(500);
    expect(MAIN_STATION.voltageV).toBe(380);
    expect(MAIN_STATION.powerKw).toBe(450);
    expect(MAIN_STATION.panelRatingA).toBe(1000);
    expect(MAIN_STATION.totalDesignFlowLps).toBe(4000);
  });

  it('defines accurate Booster Pumping Station specifications', () => {
    expect(BOOSTER_STATION.id).toBe('booster');
    expect(BOOSTER_STATION.unitCount).toBe(5);
    expect(BOOSTER_STATION.unitFlowLps).toBe(250);
    expect(BOOSTER_STATION.voltageV).toBe(380);
    expect(BOOSTER_STATION.powerKw).toBe(450);
    expect(BOOSTER_STATION.panelRatingA).toBe(1000);
  });

  it('defines Schneider Electric PLC, RTU, and SCADA automation details', () => {
    expect(AUTOMATION_SYSTEM.vendor).toBe('Schneider Electric');
    expect(AUTOMATION_SYSTEM.rtuNodeCount).toBe(18);
    expect(AUTOMATION_SYSTEM.telemetryMetrics).toEqual(
      expect.arrayContaining([
        'debit',
        'tekanan',
        'arus_motor',
        'vfd_valve',
        'kualitas_air',
        'rtu_18_rumah_meter',
      ])
    );
  });

  it('defines 97 KM carbon steel pipeline, protective coating, and Surge Tank', () => {
    expect(PIPELINE_INFRASTRUCTURE.totalLengthKm).toBe(97);
    expect(PIPELINE_INFRASTRUCTURE.material).toMatch(/Carbon Steel|Baja Karbon/i);
    expect(PIPELINE_INFRASTRUCTURE.diametersMm).toEqual([1800, 1600, 1400, 1200, 1100]);
    expect(PIPELINE_INFRASTRUCTURE.hasSurgeTank).toBe(true);
    expect(PIPELINE_INFRASTRUCTURE.protectionLayers.length).toBeGreaterThanOrEqual(2);
    expect(PIPELINE_INFRASTRUCTURE.normalOperatingPressureBar.max).toBeGreaterThan(
      PIPELINE_INFRASTRUCTURE.normalOperatingPressureBar.min
    );
  });

  it('lists all 18 Rumah Meter RTU stations from RM 01 to RM 18', () => {
    expect(RUMAH_METER_STATIONS).toHaveLength(18);
    expect(RUMAH_METER_STATIONS[0].code).toBe('RM_01');
    expect(RUMAH_METER_STATIONS[17].code).toBe('RM_18');
    expect(RUMAH_METER_STATIONS[17].km).toBe(97);
  });
});
