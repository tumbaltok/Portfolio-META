import { describe, expect, it } from 'vitest';
import { computeTiltTransform } from '../src/tilt3d';

describe('3D card tilt and dynamic glare math', () => {
  const rect = { left: 100, top: 100, width: 200, height: 100 };

  it('returns centered flat tilt when pointer is at card center', () => {
    const result = computeTiltTransform({
      pointerX: 200,
      pointerY: 150,
      rect,
      maxTiltDeg: 8,
      depthZ: 12,
    });
    expect(result.rotateX).toBe(0);
    expect(result.rotateY).toBe(0);
    expect(result.glareX).toBe(50);
    expect(result.glareY).toBe(50);
    expect(result.transform).toContain('perspective(1100px)');
  });

  it('clamps rotation angles within maxTiltDeg bounds even outside rect', () => {
    const result = computeTiltTransform({
      pointerX: 999,
      pointerY: -999,
      rect,
      maxTiltDeg: 7,
      depthZ: 10,
    });
    expect(result.rotateY).toBeLessThanOrEqual(7);
    expect(result.rotateY).toBeGreaterThanOrEqual(-7);
    expect(result.rotateX).toBeLessThanOrEqual(7);
    expect(result.rotateX).toBeGreaterThanOrEqual(-7);
  });

  it('returns neutral transform when disabled for fallback/reduced-motion', () => {
    const result = computeTiltTransform({
      pointerX: 250,
      pointerY: 170,
      rect,
      maxTiltDeg: 8,
      depthZ: 10,
      disabled: true,
    });
    expect(result.rotateX).toBe(0);
    expect(result.rotateY).toBe(0);
    expect(result.transform).toBe('');
  });
});
