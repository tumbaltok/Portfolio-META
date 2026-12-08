export type RenderMode = 'full-3d' | 'lite-3d' | '2d-fallback';

export type FallbackReason =
  | 'ok'
  | 'reduced-motion'
  | 'no-webgl'
  | 'low-spec-mobile'
  | 'save-data';

export interface CapabilityEnvironment {
  prefersReducedMotion: boolean;
  hasWebGL: boolean;
  isMobileViewport: boolean;
  deviceMemoryGb?: number;
  hardwareConcurrency?: number;
  saveData: boolean;
}

export interface CapabilityDecision {
  mode: RenderMode;
  reason: FallbackReason;
}

/**
 * Evaluates device hardware, browser preferences, and WebGL support
 * to select full 3D, lite 3D, or static 2D fallback mode.
 */
export function evaluateDeviceCapability(env: CapabilityEnvironment): CapabilityDecision {
  if (env.prefersReducedMotion) {
    return { mode: '2d-fallback', reason: 'reduced-motion' };
  }
  if (!env.hasWebGL) {
    return { mode: '2d-fallback', reason: 'no-webgl' };
  }
  if (env.saveData) {
    return { mode: '2d-fallback', reason: 'save-data' };
  }

  const lowMemory = env.deviceMemoryGb !== undefined && env.deviceMemoryGb <= 2;
  const lowCores = env.hardwareConcurrency !== undefined && env.hardwareConcurrency <= 2;

  if (env.isMobileViewport && (lowMemory || lowCores)) {
    return { mode: '2d-fallback', reason: 'low-spec-mobile' };
  }

  if (env.isMobileViewport || lowMemory) {
    return { mode: 'lite-3d', reason: 'ok' };
  }

  return { mode: 'full-3d', reason: 'ok' };
}

/**
 * Clamps device pixel ratio to keep WebGL rendering lightweight and locked near 60fps.
 */
export function computeTargetDpr(rawDpr: number, mode: RenderMode): number {
  if (mode === '2d-fallback') {
    return 1;
  }
  const safeDpr = Number.isFinite(rawDpr) && rawDpr > 0 ? rawDpr : 1;
  const ceiling = mode === 'lite-3d' ? 1.25 : 1.75;
  return Math.min(safeDpr, ceiling);
}

/**
 * Safely checks whether WebGL rendering is available in the current browser context.
 */
export function supportsWebGL(): boolean {
  if (typeof document === 'undefined') {
    return false;
  }
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

/**
 * Collects live browser environment properties for capability evaluation.
 */
export function detectBrowserCapability(): CapabilityDecision {
  if (typeof window === 'undefined') {
    return { mode: '2d-fallback', reason: 'no-webgl' };
  }
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };
  const prefersReducedMotion =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  return evaluateDeviceCapability({
    prefersReducedMotion,
    hasWebGL: supportsWebGL(),
    isMobileViewport: window.innerWidth < 768,
    deviceMemoryGb: nav.deviceMemory,
    hardwareConcurrency: nav.hardwareConcurrency,
    saveData: Boolean(nav.connection?.saveData),
  });
}
