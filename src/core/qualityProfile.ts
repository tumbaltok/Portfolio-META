export type QualityTier = 'high' | 'balanced' | 'low';

export interface QualityBudget {
  readonly tier: QualityTier;
  readonly maxPixelRatio: number;
  readonly enableShadows: boolean;
  readonly shadowMapSize: number;
  readonly radialSegmentsHigh: number;
  readonly radialSegmentsLow: number;
  readonly flowParticleCount: number;
  readonly lodNearDistance: number;
  readonly lodFarDistance: number;
}

export const QUALITY_BUDGETS: Readonly<Record<QualityTier, QualityBudget>> = {
  high: {
    tier: 'high',
    maxPixelRatio: 1.85,
    enableShadows: true,
    shadowMapSize: 2048,
    radialSegmentsHigh: 28,
    radialSegmentsLow: 12,
    flowParticleCount: 280,
    lodNearDistance: 24,
    lodFarDistance: 52,
  },
  balanced: {
    tier: 'balanced',
    maxPixelRatio: 1.4,
    enableShadows: true,
    shadowMapSize: 1024,
    radialSegmentsHigh: 20,
    radialSegmentsLow: 10,
    flowParticleCount: 180,
    lodNearDistance: 18,
    lodFarDistance: 42,
  },
  low: {
    tier: 'low',
    maxPixelRatio: 1.0,
    enableShadows: false,
    shadowMapSize: 512,
    radialSegmentsHigh: 14,
    radialSegmentsLow: 8,
    flowParticleCount: 96,
    lodNearDistance: 13,
    lodFarDistance: 32,
  },
};

export interface EnvironmentProbeInput {
  hardwareConcurrency?: number;
  deviceMemoryGb?: number;
  devicePixelRatio?: number;
  prefersReducedMotion?: boolean;
  isMobileViewport?: boolean;
}

/**
 * Selects an optimal 3D quality & LOD budget based on hardware hints and viewport class.
 */
export function selectQualityBudget(probe?: EnvironmentProbeInput): QualityBudget {
  const cores =
    probe?.hardwareConcurrency ??
    (typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 4 : 4);
  const mem =
    probe?.deviceMemoryGb ??
    (typeof navigator !== 'undefined'
      ? (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4
      : 4);
  const reduced =
    probe?.prefersReducedMotion ??
    (typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false);
  const mobile =
    probe?.isMobileViewport ??
    (typeof window !== 'undefined' ? window.innerWidth < 768 : false);

  if (reduced || cores <= 2 || mem <= 2) {
    return QUALITY_BUDGETS.low;
  }
  if (mobile || cores <= 4 || mem <= 4) {
    return QUALITY_BUDGETS.balanced;
  }
  return QUALITY_BUDGETS.high;
}

/**
 * Clamps browser devicePixelRatio safely against the active quality tier ceiling.
 */
export function resolveRenderPixelRatio(budget: QualityBudget, rawDpr?: number): number {
  const dpr = rawDpr ?? (typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1);
  return Math.max(1, Math.min(dpr, budget.maxPixelRatio));
}
