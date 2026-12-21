import {
  OFFTAKE_STATIONS,
  REGIONAL_ALLOCATIONS,
  type OfftakeStationSpec,
  type RegionKey,
} from '../domain/umbulanSystemData';

export type OperationalScenarioId =
  | 'normal'
  | 'startup'
  | 'water-hammer'
  | 'maintenance';

export interface SimulationControls {
  scenario: OperationalScenarioId;
  mainDutyPumps: number; // 0..8 (+1 standby = 9 total)
  vfdFrequencyHz: number; // 35..50 Hz
  chlorineDoseMgL: number; // 0.40..1.40 mg/L
  mainValveOpenPct: number; // 15..100 %
  boosterDutyPumps: number; // 0..4 (+1 standby = 5 total)
  selectedRmIndex: number; // 1..18
}

export interface LiveOfftakeReading extends OfftakeStationSpec {
  readonly actualFlowLps: number;
  readonly liveInletBar: number;
  readonly liveOutletBar: number;
  readonly residualChlorineMgL: number;
  readonly status: 'NORMAL' | 'LOW_PRESSURE' | 'THROTTLED' | 'OFFLINE';
}

export interface LiveRegionalReading {
  readonly key: RegionKey;
  readonly label: string;
  readonly designLps: number;
  readonly actualLps: number;
  readonly fulfillmentPct: number;
  readonly colorHex: string;
}

export interface SystemHydraulicSnapshot {
  readonly scenario: OperationalScenarioId;
  readonly scenarioBanner: string;
  // Hulu / Intake
  readonly naturalSpringLps: number;
  readonly capturedIntakeLps: number;
  readonly overflowWeirLps: number;
  readonly sluiceGateOpenPct: number;
  readonly wetWellLevelM: number;
  // Pengolahan & Main Pump Station
  readonly rawTurbidityNtu: number;
  readonly treatedPh: number;
  readonly tdsPpm: number;
  readonly chlorineDoseMgL: number;
  readonly clearwellCl2MgL: number;
  readonly mainActivePumps: number;
  readonly mainStandbyPumps: number;
  readonly pumpShaftRpm: number;
  readonly vfdFrequencyHz: number;
  readonly mainDischargeBar: number;
  readonly panelCurrentAmp: number;
  readonly mainPowerMw: number;
  readonly specificEnergyKwhM3: number;
  // Surge Vessel
  readonly surgeWaterFillPct: number;
  readonly surgeAirCushionPct: number;
  readonly transientWaveDeltaBar: number;
  readonly surgeStateLabel: 'SIAGA STABIL' | 'EKSPANSI ANTI-VAKUM' | 'MEREDAM KEJUT TEKAN';
  // Transmisi 97 KM & Booster
  readonly mainValveOpenPct: number;
  readonly trunkVelocityMs: number;
  readonly airValveState: 'SEALED_PRESSURIZED' | 'VENTING_MICROBUBBLE' | 'VACUUM_INTAKE';
  readonly iccpPotentialMv: number;
  readonly boosterActivePumps: number;
  readonly boosterSuctionBar: number;
  readonly boosterDischargeBar: number;
  readonly boosterPowerMw: number;
  // Hilir / Offtake & Reservoir
  readonly terminalResidualCl2MgL: number;
  readonly gfsReservoirFillPct: number;
  readonly totalDeliveredLps: number;
  readonly offtakes: readonly LiveOfftakeReading[];
  readonly regions: readonly LiveRegionalReading[];
}

export const DEFAULT_CONTROLS: SimulationControls = {
  scenario: 'normal',
  mainDutyPumps: 8,
  vfdFrequencyHz: 50.0,
  chlorineDoseMgL: 0.8,
  mainValveOpenPct: 100,
  boosterDutyPumps: 4,
  selectedRmIndex: 18,
};

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * Applies time-varying scenario overrides (Start-Up VFD ramp, Transient Water Hammer,
 * or Sectional Maintenance Throttle) on top of base operator controls.
 */
export function resolveScenarioControls(
  base: SimulationControls,
  elapsedSec: number
): { effective: SimulationControls; transientPhase: number; banner: string } {
  if (base.scenario === 'normal') {
    return {
      effective: base,
      transientPhase: 0,
      banner: 'Operasi Penuh 24/7 • Aliran Curah 4.000 L/s Terkendali SCADA',
    };
  }

  if (base.scenario === 'startup') {
    // 14-second cyclic soft start-up sequence
    const cycle = (elapsedSec % 14) / 14;
    const ramp = cycle < 0.75 ? cycle / 0.75 : 1;
    const smooth = ramp * ramp * (3 - 2 * ramp);
    const mainDutyPumps = Math.max(1, Math.round(1 + 7 * smooth));
    const vfdFrequencyHz = Number((35 + 15 * smooth).toFixed(1));
    const mainValveOpenPct = Math.round(25 + 75 * smooth);
    const boosterDutyPumps = Math.max(1, Math.round(1 + 3 * smooth));
    return {
      effective: {
        ...base,
        mainDutyPumps,
        vfdFrequencyHz,
        mainValveOpenPct,
        boosterDutyPumps,
      },
      transientPhase: 0.15 * Math.sin(smooth * Math.PI),
      banner:
        ramp < 0.98
          ? `Sekuens Start-Up Bertahap: Sinkronisasi ${mainDutyPumps}/8 Pompa KSB • VFD ${vfdFrequencyHz} Hz`
          : 'Start-Up Selesai • Tekanan Header DN 1800 Stabil pada Kapasitas Penuh',
    };
  }

  if (base.scenario === 'water-hammer') {
    // 12-second transient surge cycle: rapid valve closure -> negative wave -> positive surge -> damped recovery
    const t = (elapsedSec % 12) / 12;
    let valve = 100;
    let wave = 0;
    let banner = 'Simulasi Transien Hidraulik • Surge Vessel Siaga';

    if (t < 0.25) {
      const k = t / 0.25;
      valve = Math.round(100 - 65 * k);
      wave = -1.6 * Math.sin(k * Math.PI);
      banner = 'Gangguan Transien: Penutupan Cepat Katup • Ekspansi Udara Surge Cegah Vakum';
    } else if (t < 0.65) {
      const k = (t - 0.25) / 0.4;
      valve = 35;
      wave = 2.4 * Math.exp(-2.2 * k) * Math.sin(k * Math.PI * 2.5);
      banner = 'Gelombang Balik Water Hammer Diserap Bantalan Udara Hydropneumatic Surge Vessel';
    } else {
      const k = (t - 0.65) / 0.35;
      valve = Math.round(35 + 65 * k);
      wave = 0.25 * (1 - k);
      banner = 'Pemulihan Tekanan Transmisi • Pipa Baja Karbon Aman di Bawah Batas PN16';
    }

    return {
      effective: {
        ...base,
        mainDutyPumps: Math.max(6, base.mainDutyPumps),
        vfdFrequencyHz: 48.0,
        mainValveOpenPct: valve,
      },
      transientPhase: wave,
      banner,
    };
  }

  // 'maintenance' — sectional throttling & 1 pump bay maintenance
  return {
    effective: {
      ...base,
      mainDutyPumps: Math.min(6, Math.max(4, base.mainDutyPumps - 2)),
      vfdFrequencyHz: 45.5,
      mainValveOpenPct: 72,
      boosterDutyPumps: 3,
    },
    transientPhase: 0,
    banner: 'Mode Pemeliharaan Terjadwal • Isolasi Dismantling Joint & Operasi Parsial Terkendali',
  };
}

/**
 * Computes a complete, physically consistent end-to-end hydraulic, electrical,
 * water quality (chlorine first-order decay), and 18-offtake custody snapshot.
 */
export function computeHydraulicSnapshot(
  rawControls: SimulationControls,
  elapsedSec = 0
): SystemHydraulicSnapshot {
  const { effective, transientPhase, banner } = resolveScenarioControls(rawControls, elapsedSec);

  const mainPumps = Math.round(clamp(effective.mainDutyPumps, 0, 8));
  const mainStandby = 9 - mainPumps;
  const freqHz = Number(clamp(effective.vfdFrequencyHz, 35, 50).toFixed(1));
  const doseMgL = Number(clamp(effective.chlorineDoseMgL, 0.4, 1.4).toFixed(2));
  const valvePct = Math.round(clamp(effective.mainValveOpenPct, 15, 100));
  const boosterPumps = Math.round(clamp(effective.boosterDutyPumps, 0, 4));

  // Affinity laws: Flow Q ~ N, Head H ~ N^2, Shaft Power P ~ N^3
  const speedRatio = mainPumps > 0 ? freqHz / 50 : 0;
  // Non-linear butterfly valve Cv curve
  const valveNorm = valvePct / 100;
  const valveFlowFactor = mainPumps > 0 ? Math.pow(valveNorm, 0.68) : 0;

  const capturedIntakeLps = Math.round(mainPumps * 500 * speedRatio * valveFlowFactor);
  const naturalSpringLps = 4550;
  const overflowWeirLps = Math.max(0, naturalSpringLps - capturedIntakeLps);
  const sluiceGateOpenPct = mainPumps === 0 ? 12 : Math.round(25 + 75 * (capturedIntakeLps / 4000));
  const wetWellLevelM = Number((4.25 - (capturedIntakeLps / 4000) * 0.55).toFixed(2));

  // Main Pump Hall Mechanical & Electrical metrics (450 kW nominal @ 50 Hz, 380V 3-phase)
  const pumpShaftRpm = mainPumps > 0 ? Math.round(1480 * speedRatio) : 0;
  const unitLoadFactor = Math.pow(speedRatio, 2.75) * (0.42 + 0.58 * valveFlowFactor);
  const unitPowerKw = mainPumps > 0 ? 450 * unitLoadFactor : 0;
  const mainPowerMw = Number(((unitPowerKw * mainPumps) / 1000).toFixed(2));
  // I = P / (sqrt(3) * V * PF * eff) -> ~855 A at 450 kW, 380V, PF=0.86, eff=0.925
  const panelCurrentAmp =
    mainPumps > 0 ? Math.min(995, Math.round(860 * unitLoadFactor)) : 0;

  const baseDischargeBar =
    mainPumps > 0
      ? 12.4 * Math.pow(speedRatio, 1.85) * (0.86 + 0.14 * (mainPumps / 8)) * (1.08 - 0.08 * valveNorm)
      : 1.8;
  const mainDischargeBar = Number(clamp(baseDischargeBar + transientPhase, 1.5, 15.6).toFixed(2));

  // Specific energy kWh / m3 across main station
  const flowM3PerHour = capturedIntakeLps * 3.6;
  const specificEnergyKwhM3 =
    flowM3PerHour > 10 ? Number(((mainPowerMw * 1000) / flowM3PerHour).toFixed(3)) : 0;

  // Surge Vessel state (normal 55% water / 45% compressed air cushion)
  const surgeWaterFillPct = Math.round(clamp(55 + transientPhase * 11, 28, 82));
  const surgeAirCushionPct = 100 - surgeWaterFillPct;
  const surgeStateLabel: SystemHydraulicSnapshot['surgeStateLabel'] =
    transientPhase < -0.35
      ? 'EKSPANSI ANTI-VAKUM'
      : transientPhase > 0.35
        ? 'MEREDAM KEJUT TEKAN'
        : 'SIAGA STABIL';

  // Trunk pipeline velocity in DN 1800 header (Area = pi * 0.9^2 = 2.545 m^2)
  const trunkVelocityMs = Number(((capturedIntakeLps / 1000) / 2.545).toFixed(2));
  const airValveState: SystemHydraulicSnapshot['airValveState'] =
    transientPhase < -0.35
      ? 'VACUUM_INTAKE'
      : capturedIntakeLps > 0 && capturedIntakeLps < 2200
        ? 'VENTING_MICROBUBBLE'
        : 'SEALED_PRESSURIZED';

  // Water quality & First-order chlorine decay along 97 km
  const clearwellCl2MgL = Number((doseMgL * 0.94).toFixed(2));
  const avgSpeedKmPerHour = Math.max(1.8, trunkVelocityMs * 3.6);
  const decayRatePerHour = 0.042; // clean lined transmission pipe decay constant k

  // Booster Station around KM 83-87
  const flowScale = capturedIntakeLps / 4000;
  const boosterSuctionBar = Number(
    clamp(mainDischargeBar * 0.44 + 0.3, 1.4, 7.5).toFixed(2)
  );
  const boosterGainBar =
    boosterPumps > 0 && capturedIntakeLps > 0
      ? 4.3 * (boosterPumps / 4) * Math.min(1.05, 0.55 + 0.45 * speedRatio)
      : 0;
  const boosterDischargeBar = Number((boosterSuctionBar + boosterGainBar).toFixed(2));
  const boosterPowerMw =
    capturedIntakeLps > 0
      ? Number(((boosterPumps * 260 * Math.pow(Math.max(0.6, speedRatio), 2.4)) / 1000).toFixed(2))
      : 0;

  // Evaluate 18 Rumah Meter stations
  const offtakes: LiveOfftakeReading[] = OFFTAKE_STATIONS.map((rm) => {
    const isPostBooster = rm.index >= 17;
    const boosterFactor = isPostBooster
      ? boosterPumps > 0
        ? 0.65 + 0.35 * (boosterPumps / 4)
        : 0.32
      : 1.0;

    const actualFlowLps = Math.round(rm.designFlowLps * flowScale * boosterFactor);

    const frictionDropRatio = rm.km / 97;
    const rawInletBar = isPostBooster
      ? boosterDischargeBar - (rm.km - 86) * 0.25
      : mainDischargeBar - frictionDropRatio * (mainDischargeBar - boosterSuctionBar);

    const liveInletBar = Number(clamp(rawInletBar, 1.0, 15.2).toFixed(2));
    const liveOutletBar =
      actualFlowLps === 0
        ? 0.5
        : Number(Math.min(rm.regulatedOutletBar, Math.max(1.2, liveInletBar - 0.8)).toFixed(2));

    const travelHours = rm.km / avgSpeedKmPerHour;
    let residualChlorineMgL = Number(
      (clearwellCl2MgL * Math.exp(-decayRatePerHour * travelHours)).toFixed(2)
    );
    // Downstream trimming booster chlorination keeps Gresik >= 0.22 mg/L when running
    if (isPostBooster && boosterPumps > 0 && residualChlorineMgL < 0.26) {
      residualChlorineMgL = Number((residualChlorineMgL + 0.12).toFixed(2));
    }

    const status: LiveOfftakeReading['status'] =
      actualFlowLps <= 0
        ? 'OFFLINE'
        : liveInletBar < 3.2
          ? 'LOW_PRESSURE'
          : valvePct < 80
            ? 'THROTTLED'
            : 'NORMAL';

    return {
      ...rm,
      actualFlowLps,
      liveInletBar,
      liveOutletBar,
      residualChlorineMgL,
      status,
    };
  });

  const totalDeliveredLps = offtakes.reduce((acc, item) => acc + item.actualFlowLps, 0);
  const terminalResidualCl2MgL = offtakes[offtakes.length - 1]?.residualChlorineMgL ?? 0;

  const regions: LiveRegionalReading[] = REGIONAL_ALLOCATIONS.map((reg) => {
    const actualLps = offtakes
      .filter((o) => o.region === reg.key)
      .reduce((sum, o) => sum + o.actualFlowLps, 0);
    const fulfillmentPct =
      reg.allocationLps > 0
        ? Math.min(100, Math.round((actualLps / reg.allocationLps) * 100))
        : 0;
    return {
      key: reg.key,
      label: reg.label,
      designLps: reg.allocationLps,
      actualLps,
      fulfillmentPct,
      colorHex: reg.colorHex,
    };
  });

  const gfsReservoirFillPct = Math.round(clamp(62 + flowScale * 24, 30, 94));

  return {
    scenario: rawControls.scenario,
    scenarioBanner: banner,
    naturalSpringLps,
    capturedIntakeLps,
    overflowWeirLps,
    sluiceGateOpenPct,
    wetWellLevelM,
    rawTurbidityNtu: 0.39,
    treatedPh: 7.34,
    tdsPpm: 174,
    chlorineDoseMgL: doseMgL,
    clearwellCl2MgL,
    mainActivePumps: mainPumps,
    mainStandbyPumps: mainStandby,
    pumpShaftRpm,
    vfdFrequencyHz: freqHz,
    mainDischargeBar,
    panelCurrentAmp,
    mainPowerMw,
    specificEnergyKwhM3,
    surgeWaterFillPct,
    surgeAirCushionPct,
    transientWaveDeltaBar: Number(transientPhase.toFixed(2)),
    surgeStateLabel,
    mainValveOpenPct: valvePct,
    trunkVelocityMs,
    airValveState,
    iccpPotentialMv: -895,
    boosterActivePumps: boosterPumps,
    boosterSuctionBar,
    boosterDischargeBar,
    boosterPowerMw,
    terminalResidualCl2MgL,
    gfsReservoirFillPct,
    totalDeliveredLps,
    offtakes,
    regions,
  };
}
