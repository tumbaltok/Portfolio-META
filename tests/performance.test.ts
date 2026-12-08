import { describe, expect, it } from 'vitest';
import { computeTargetDpr, evaluateDeviceCapability } from '../src/performance';

describe('3D capability detection and 2D fallback rules', () => {
  it('forces 2d-fallback when user prefers reduced motion', () => {
    const decision = evaluateDeviceCapability({
      prefersReducedMotion: true,
      hasWebGL: true,
      isMobileViewport: false,
      deviceMemoryGb: 16,
      hardwareConcurrency: 8,
      saveData: false,
    });
    expect(decision.mode).toBe('2d-fallback');
    expect(decision.reason).toBe('reduced-motion');
  });

  it('forces 2d-fallback when WebGL is unavailable', () => {
    const decision = evaluateDeviceCapability({
      prefersReducedMotion: false,
      hasWebGL: false,
      isMobileViewport: false,
      deviceMemoryGb: 8,
      hardwareConcurrency: 4,
      saveData: false,
    });
    expect(decision.mode).toBe('2d-fallback');
    expect(decision.reason).toBe('no-webgl');
  });

  it('forces 2d-fallback on low-spec mobile or data-saver mode', () => {
    const lowSpecMobile = evaluateDeviceCapability({
      prefersReducedMotion: false,
      hasWebGL: true,
      isMobileViewport: true,
      deviceMemoryGb: 2,
      hardwareConcurrency: 2,
      saveData: false,
    });
    expect(lowSpecMobile.mode).toBe('2d-fallback');

    const saveDataMode = evaluateDeviceCapability({
      prefersReducedMotion: false,
      hasWebGL: true,
      isMobileViewport: false,
      deviceMemoryGb: 8,
      hardwareConcurrency: 8,
      saveData: true,
    });
    expect(saveDataMode.mode).toBe('2d-fallback');
  });

  it('enables lite-3d on capable mobile and full-3d on capable desktop', () => {
    const mobileCapable = evaluateDeviceCapability({
      prefersReducedMotion: false,
      hasWebGL: true,
      isMobileViewport: true,
      deviceMemoryGb: 6,
      hardwareConcurrency: 6,
      saveData: false,
    });
    expect(mobileCapable.mode).toBe('lite-3d');

    const desktopCapable = evaluateDeviceCapability({
      prefersReducedMotion: false,
      hasWebGL: true,
      isMobileViewport: false,
      deviceMemoryGb: 16,
      hardwareConcurrency: 8,
      saveData: false,
    });
    expect(desktopCapable.mode).toBe('full-3d');
  });

  it('clamps device pixel ratio to maintain 60fps performance', () => {
    expect(computeTargetDpr(3, 'full-3d')).toBe(1.75);
    expect(computeTargetDpr(3, 'lite-3d')).toBe(1.25);
    expect(computeTargetDpr(1, 'full-3d')).toBe(1);
    expect(computeTargetDpr(2, '2d-fallback')).toBe(1);
  });
});
