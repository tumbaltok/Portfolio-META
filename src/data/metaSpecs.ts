export type StationId = 'umbulan' | 'booster';
export type RegionId = 'pasuruan' | 'sidoarjo' | 'surabaya' | 'gresik';

export interface StationSpec {
  readonly id: StationId;
  readonly name: string;
  readonly location: string;
  readonly pumpModel: string;
  readonly unitCount: number;
  readonly defaultDutyUnits: number;
  readonly unitFlowLps: number;
  readonly totalDesignFlowLps: number;
  readonly voltageV: number;
  readonly powerKw: number;
  readonly panelRatingA: number;
  readonly nominalPressureBar: number;
}

export interface RumahMeterStation {
  readonly index: number;
  readonly code: string;
  readonly name: string;
  readonly km: number;
  readonly diameterMm: number;
  readonly region: RegionId;
  readonly nominalPressureBar: number;
}

export const MAIN_STATION: StationSpec = {
  id: 'umbulan',
  name: 'Stasiun Pompa Utama Umbulan',
  location: 'Intake Mata Air Umbulan, Kab. Pasuruan',
  pumpModel: 'KSB RDLO Split-Case Centrifugal',
  unitCount: 9,
  defaultDutyUnits: 8,
  unitFlowLps: 500,
  totalDesignFlowLps: 4000,
  voltageV: 380,
  powerKw: 450,
  panelRatingA: 1000,
  nominalPressureBar: 12.4,
};

export const BOOSTER_STATION: StationSpec = {
  id: 'booster',
  name: 'Stasiun Pompa Booster',
  location: 'Koridor Hilir Transmisi menuju Kab. Gresik',
  pumpModel: 'KSB RDLO Booster High-Head',
  unitCount: 5,
  defaultDutyUnits: 4,
  unitFlowLps: 250,
  totalDesignFlowLps: 1250,
  voltageV: 380,
  powerKw: 450,
  panelRatingA: 1000,
  nominalPressureBar: 9.8,
};

export const AUTOMATION_SYSTEM = {
  vendor: 'Schneider Electric',
  architecture: 'PLC Modicon + RTU Telemetry + VFD + SCADA Control Room',
  rtuNodeCount: 18,
  telemetryMetrics: [
    'debit',
    'tekanan',
    'arus_motor',
    'vfd_valve',
    'kualitas_air',
    'rtu_18_rumah_meter',
  ] as const,
};

export const PIPELINE_INFRASTRUCTURE = {
  totalLengthKm: 97,
  material: 'Baja Karbon (Carbon Steel)',
  diametersMm: [1800, 1600, 1400, 1200, 1100] as const,
  hasSurgeTank: true,
  surgeTankRole: 'Peredam lonjakan tekanan transien (Anti-Water Hammer) saat start/stop pompa & perubahan valve',
  protectionLayers: [
    'Internal Food-Grade Cement Mortar & Epoxy Lining',
    'Eksternal Lapisan Anti-Korosi & Proteksi Katodik (Cathodic Protection)',
  ] as const,
  normalOperatingPressureBar: {
    min: 4.5,
    max: 14.5,
  },
};

export const RUMAH_METER_STATIONS: readonly RumahMeterStation[] = [
  { index: 1, code: 'RM_01', name: 'RM 01 - Winongan', km: 2.5, diameterMm: 1800, region: 'pasuruan', nominalPressureBar: 12.2 },
  { index: 2, code: 'RM_02', name: 'RM 02 - Pohjentrek', km: 7.8, diameterMm: 1800, region: 'pasuruan', nominalPressureBar: 11.8 },
  { index: 3, code: 'RM_03', name: 'RM 03 - Pleret', km: 12.3, diameterMm: 1800, region: 'pasuruan', nominalPressureBar: 11.4 },
  { index: 4, code: 'RM_04', name: 'RM 04 - PIER', km: 17.5, diameterMm: 1800, region: 'pasuruan', nominalPressureBar: 10.9 },
  { index: 5, code: 'RM_05', name: 'RM 05 - Bangil', km: 23.2, diameterMm: 1600, region: 'pasuruan', nominalPressureBar: 10.3 },
  { index: 6, code: 'RM_06', name: 'RM 06 - Gempol', km: 31.9, diameterMm: 1600, region: 'pasuruan', nominalPressureBar: 9.7 },
  { index: 7, code: 'RM_07', name: 'RM 07 - Porong PDAB', km: 38.4, diameterMm: 1600, region: 'sidoarjo', nominalPressureBar: 9.1 },
  { index: 8, code: 'RM_08', name: 'RM 08 - Porong PDAM', km: 40.1, diameterMm: 1600, region: 'sidoarjo', nominalPressureBar: 8.9 },
  { index: 9, code: 'RM_09', name: 'RM 09 - Tanggulangin', km: 46.5, diameterMm: 1400, region: 'sidoarjo', nominalPressureBar: 8.4 },
  { index: 10, code: 'RM_10', name: 'RM 10 - Candi', km: 52.0, diameterMm: 1400, region: 'sidoarjo', nominalPressureBar: 7.9 },
  { index: 11, code: 'RM_11', name: 'RM 11 - Sidoarjo', km: 56.8, diameterMm: 1400, region: 'sidoarjo', nominalPressureBar: 7.5 },
  { index: 12, code: 'RM_12', name: 'RM 12 - Buduran', km: 61.4, diameterMm: 1400, region: 'sidoarjo', nominalPressureBar: 7.1 },
  { index: 13, code: 'RM_13', name: 'RM 13 - Gedangan', km: 66.0, diameterMm: 1400, region: 'sidoarjo', nominalPressureBar: 6.7 },
  { index: 14, code: 'RM_14', name: 'RM 14 - Waru', km: 71.5, diameterMm: 1400, region: 'sidoarjo', nominalPressureBar: 6.3 },
  { index: 15, code: 'RM_15', name: 'RM 15 - Wonocolo', km: 77.2, diameterMm: 1200, region: 'surabaya', nominalPressureBar: 5.9 },
  { index: 16, code: 'RM_16', name: 'RM 16 - Putat Gedhe', km: 82.6, diameterMm: 1200, region: 'surabaya', nominalPressureBar: 5.5 },
  { index: 17, code: 'RM_17', name: 'RM 17 - Alas Malang', km: 87.3, diameterMm: 1200, region: 'surabaya', nominalPressureBar: 9.6 },
  { index: 18, code: 'RM_18', name: 'RM 18 - Giri', km: 97.0, diameterMm: 1100, region: 'gresik', nominalPressureBar: 6.8 },
];
