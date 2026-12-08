import {
  BOOSTER_STATION,
  MAIN_STATION,
  RUMAH_METER_STATIONS,
  type RumahMeterStation,
  type StationId,
  type StationSpec,
} from './data/metaSpecs';

export interface TelemetryInput {
  stationId: StationId;
  activeUnits: number;
  frequencyHz: number;
  valveOpenPercent: number;
}

export interface WaterQualityReadout {
  ph: number;
  turbidityNtu: number;
  tdsPpm: number;
}

export interface StationTelemetry {
  stationId: StationId;
  stationName: string;
  totalUnits: number;
  activeUnits: number;
  standbyUnits: number;
  flowLps: number;
  pressureBar: number;
  currentPerPanelA: number;
  totalCurrentA: number;
  voltageV: number;
  powerPerUnitKw: number;
  panelRatingA: number;
  frequencyHz: number;
  valveOpenPercent: number;
  vfdState: 'RUNNING' | 'IDLE';
  surgeTankDampingStatus: 'SIAGA AKTIF' | 'STANDBY';
  waterQuality: WaterQualityReadout;
}

export interface RtuNodeTelemetry extends RumahMeterStation {
  flowReached: boolean;
  rtuStatus: 'ONLINE';
  livePressureBar: number;
  valveState: 'MODULATING' | 'OPEN';
}

const STATION_SPECS: Record<StationId, StationSpec> = {
  umbulan: MAIN_STATION,
  booster: BOOSTER_STATION,
};

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * Calculates realistic Schneider Electric PLC/SCADA pump, electrical, pressure,
 * and water quality telemetry for either Umbulan Main Station or Booster Station.
 */
export function calculateStationTelemetry(input: TelemetryInput): StationTelemetry {
  const spec = STATION_SPECS[input.stationId];
  const activeUnits = Math.round(clamp(input.activeUnits, 0, spec.unitCount));
  const standbyUnits = spec.unitCount - activeUnits;
  const frequencyHz = Number(clamp(input.frequencyHz, 30, 50).toFixed(1));
  const valveOpenPercent = Math.round(clamp(input.valveOpenPercent, 0, 100));

  const speedFactor = activeUnits > 0 ? frequencyHz / 50 : 0;
  const valveFactor = valveOpenPercent / 100;
  const flowLps = Math.round(activeUnits * spec.unitFlowLps * speedFactor * valveFactor);

  // 450 kW @ 380V 3-phase nominal load yields ~845A per pump panel at 50 Hz (under 1000A panel ceiling)
  const loadRatio = speedFactor * (0.38 + 0.62 * valveFactor);
  const currentPerPanelA =
    activeUnits > 0 ? Math.min(spec.panelRatingA, Math.round(865 * Math.pow(loadRatio, 0.85))) : 0;

  const unitPressureRatio = spec.unitCount > 0 ? activeUnits / spec.defaultDutyUnits : 0;
  const rawPressure =
    activeUnits > 0
      ? spec.nominalPressureBar * (0.52 + 0.48 * Math.min(1.15, unitPressureRatio) * speedFactor)
      : 2.2;
  const pressureBar = Number(rawPressure.toFixed(1));

  // Slight realistic variation tied to flow and station while remaining within drinking water standards
  const ph = Number((7.24 + (input.stationId === 'umbulan' ? 0.06 : -0.04) + speedFactor * 0.05).toFixed(2));
  const turbidityNtu = Number((0.42 + (1 - valveFactor) * 0.12).toFixed(2));
  const tdsPpm = Math.round(168 + (input.stationId === 'booster' ? 6 : 0) + activeUnits * 1.5);

  return {
    stationId: spec.id,
    stationName: spec.name,
    totalUnits: spec.unitCount,
    activeUnits,
    standbyUnits,
    flowLps,
    pressureBar,
    currentPerPanelA,
    totalCurrentA: currentPerPanelA * activeUnits,
    voltageV: spec.voltageV,
    powerPerUnitKw: spec.powerKw,
    panelRatingA: spec.panelRatingA,
    frequencyHz,
    valveOpenPercent,
    vfdState: activeUnits > 0 ? 'RUNNING' : 'IDLE',
    surgeTankDampingStatus: activeUnits > 0 ? 'SIAGA AKTIF' : 'STANDBY',
    waterQuality: {
      ph,
      turbidityNtu,
      tdsPpm,
    },
  };
}

/**
 * Builds the 18-node Schneider Electric RTU connectivity matrix synchronized
 * with the current flow position (KM) along the 97 KM transmission pipeline.
 */
export function buildRtuMatrix(progressKm: number): RtuNodeTelemetry[] {
  const safeKm = clamp(progressKm, 0, 97);
  return RUMAH_METER_STATIONS.map((station) => {
    const flowReached = safeKm >= station.km || safeKm >= 95;
    return {
      ...station,
      flowReached,
      rtuStatus: 'ONLINE',
      livePressureBar: Number(
        (station.nominalPressureBar + (flowReached ? 0.2 : -0.4)).toFixed(1)
      ),
      valveState: flowReached ? 'OPEN' : 'MODULATING',
    };
  });
}
