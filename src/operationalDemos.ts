import { BOOSTER_STATION, MAIN_STATION, type StationId } from './data/metaSpecs';
import { calculateStationTelemetry, type StationTelemetry } from './scadaSimulation';

export type DemoId = 'free' | 'startup' | 'surge-hammer' | 'tour';
export type CameraFocusTarget = 'overview' | 'pump' | 'mcc' | 'surge' | 'pipe' | 'valve';

export interface DemoScenarioMeta {
  readonly id: DemoId;
  readonly title: string;
  readonly subtitle: string;
  readonly durationSec: number;
}

export interface ManualOverrideInput {
  activeUnits: number;
  frequencyHz: number;
  valveOpenPercent: number;
}

export interface DemoFrameState {
  demoId: DemoId;
  progress: number;
  activeUnits: number;
  frequencyHz: number;
  valveOpenPercent: number;
  surgeAbsorptionPercent: number;
  cameraTargetFocus: CameraFocusTarget;
  statusMessage: string;
  telemetry: StationTelemetry;
}

export interface WorldScreenInput {
  ndcX: number;
  ndcY: number;
  ndcZ: number;
  width: number;
  height: number;
}

export interface ProjectedHotspotPoint {
  x: number;
  y: number;
  visible: boolean;
}

export const DEMO_SCENARIOS: readonly DemoScenarioMeta[] = [
  {
    id: 'free',
    title: 'Mode Bebas',
    subtitle: 'Inspeksi orbit 3D & kendali manual VFD',
    durationSec: 0,
  },
  {
    id: 'startup',
    title: 'Start-Up 4.000 L/s',
    subtitle: 'Ramping VFD 35→50 Hz & paralel pompa 1000 A',
    durationSec: 12,
  },
  {
    id: 'surge-hammer',
    title: 'Proteksi Surge Tank',
    subtitle: 'Redam lonjakan tekanan anti-water hammer',
    durationSec: 10,
  },
  {
    id: 'tour',
    title: 'Tur Kamera Stasiun',
    subtitle: 'Jelajah otomatis pompa, MCC, Surge & pipa',
    durationSec: 14,
  },
];

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function easeInOut(t: number): number {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
}

/**
 * Evaluates a normalized [0..1] timeline frame for any of the 4 Operational Digital Twin demos,
 * driving both the Three.js workcell visuals and the live Schneider Electric telemetry panels.
 */
export function evaluateDemoFrame(
  demoId: DemoId,
  progress: number,
  stationId: StationId,
  manual?: ManualOverrideInput
): DemoFrameState {
  const p = clamp(progress, 0, 1);
  const spec = stationId === 'umbulan' ? MAIN_STATION : BOOSTER_STATION;
  const targetUnits = spec.defaultDutyUnits;

  let activeUnits = manual?.activeUnits ?? targetUnits;
  let frequencyHz = manual?.frequencyHz ?? 50;
  let valveOpenPercent = manual?.valveOpenPercent ?? 100;
  let surgeAbsorptionPercent = 12;
  let cameraTargetFocus: CameraFocusTarget = 'overview';
  let statusMessage = 'Siaga &bull; Kontrol bebas operator aktif';

  if (demoId === 'startup') {
    const eased = easeInOut(p);
    activeUnits = Math.max(1, Math.round(1 + (targetUnits - 1) * eased));
    frequencyHz = Number((35 + 15 * eased).toFixed(1));
    valveOpenPercent = Math.round(25 + 75 * eased);
    surgeAbsorptionPercent = Math.round(18 + Math.sin(p * Math.PI) * 24);
    cameraTargetFocus = p < 0.45 ? 'pump' : p < 0.78 ? 'mcc' : 'pipe';
    statusMessage =
      p < 0.95
        ? `Ramping VFD ${frequencyHz} Hz • Sinkronisasi ${activeUnits} unit pompa`
        : `Operasi penuh tercapai (${spec.totalDesignFlowLps.toLocaleString('id-ID')} L/s nominal)`;
  } else if (demoId === 'surge-hammer') {
    activeUnits = targetUnits;
    if (p < 0.3) {
      const k = p / 0.3;
      valveOpenPercent = Math.round(100 - 65 * easeInOut(k));
      frequencyHz = Number((50 - 7 * easeInOut(k)).toFixed(1));
      surgeAbsorptionPercent = Math.round(20 + 48 * easeInOut(k));
      cameraTargetFocus = 'valve';
      statusMessage = 'Penutupan cepat Motorized Valve • Gelombang tekanan terdeteksi';
    } else if (p < 0.65) {
      const k = (p - 0.3) / 0.35;
      valveOpenPercent = 35;
      frequencyHz = 43;
      surgeAbsorptionPercent = Math.round(68 + Math.sin(k * Math.PI) * 26);
      cameraTargetFocus = 'surge';
      statusMessage = 'Surge Tank aktif menyerap transien Anti-Water Hammer';
    } else {
      const k = easeInOut((p - 0.65) / 0.35);
      valveOpenPercent = Math.round(35 + 65 * k);
      frequencyHz = Number((43 + 7 * k).toFixed(1));
      surgeAbsorptionPercent = Math.round(68 - 52 * k);
      cameraTargetFocus = 'pipe';
      statusMessage = 'Tekanan pipa baja karbon kembali stabil (Surge Tank siaga)';
    }
  } else if (demoId === 'tour') {
    activeUnits = targetUnits;
    frequencyHz = 50;
    valveOpenPercent = 100;
    surgeAbsorptionPercent = 15;
    if (p < 0.25) {
      cameraTargetFocus = 'pump';
      statusMessage = 'Inspeksi Unit Pompa 450 kW (380 V • Split-Case Volute)';
    } else if (p < 0.5) {
      cameraTargetFocus = 'mcc';
      statusMessage = 'Inspeksi Panel MCC 1.000 A & PLC Schneider Electric';
    } else if (p < 0.75) {
      cameraTargetFocus = 'surge';
      statusMessage = 'Inspeksi Surge Tank Anti-Water Hammer';
    } else {
      cameraTargetFocus = 'pipe';
      statusMessage = 'Inspeksi Pipa Transmisi Baja Karbon Ø 1.800 mm (97 KM)';
    }
  }

  const telemetry = calculateStationTelemetry({
    stationId,
    activeUnits,
    frequencyHz,
    valveOpenPercent,
  });

  // Add transient bar reflection during surge-hammer demo while damped safely by Surge Tank
  const dampedPressure =
    demoId === 'surge-hammer' && p >= 0.25 && p <= 0.7
      ? Number((telemetry.pressureBar + (surgeAbsorptionPercent / 100) * 1.9).toFixed(1))
      : telemetry.pressureBar;

  return {
    demoId,
    progress: p,
    activeUnits,
    frequencyHz,
    valveOpenPercent,
    surgeAbsorptionPercent,
    cameraTargetFocus,
    statusMessage,
    telemetry: {
      ...telemetry,
      pressureBar: dampedPressure,
    },
  };
}

/**
 * Converts normalized device coordinates ([-1..1]) into screen pixel coordinates
 * for HTML hotspot pins pinned onto the Three.js workcell canvas.
 */
export function projectWorldToScreen(input: WorldScreenInput): ProjectedHotspotPoint {
  if (input.ndcZ < -1 || input.ndcZ > 1 || input.width <= 0 || input.height <= 0) {
    return { x: 0, y: 0, visible: false };
  }

  const x = Math.round(((input.ndcX + 1) / 2) * input.width);
  const y = Math.round(((-input.ndcY + 1) / 2) * input.height);
  const visible = x >= -20 && x <= input.width + 20 && y >= -20 && y <= input.height + 20;

  return { x, y, visible };
}
