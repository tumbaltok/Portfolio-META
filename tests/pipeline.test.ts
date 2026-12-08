import { describe, expect, it } from 'vitest';
import { computePipelineMetrics, resolveRegionVisibility } from '../src/pipeline';

describe('97 KM pipeline scroll telemetry & region filter logic', () => {
  it('clamps progress between 0 and 1 and computes KM out of 97.0 KM', () => {
    const start = computePipelineMetrics(-50, 1000);
    expect(start.progress).toBe(0);
    expect(start.currentKm).toBe('0.0');
    expect(start.miniBarPercent).toBe(2);

    const mid = computePipelineMetrics(500, 1000);
    expect(mid.progress).toBe(0.5);
    expect(mid.currentKm).toBe('48.5');
    expect(mid.percentHeight).toBe('50.0');
    expect(mid.isEndReached).toBe(false);

    const end = computePipelineMetrics(1500, 1000);
    expect(end.progress).toBe(1);
    expect(end.currentKm).toBe('97.0');
    expect(end.isEndReached).toBe(true);
  });

  it('handles zero total distance safely without NaN', () => {
    const safe = computePipelineMetrics(100, 0);
    expect(safe.progress).toBe(0);
    expect(safe.currentKm).toBe('0.0');
  });

  it('resolves station visibility for region filters accurately', () => {
    expect(resolveRegionVisibility('pasuruan', 'all')).toBe(true);
    expect(resolveRegionVisibility('sidoarjo', 'sidoarjo')).toBe(true);
    expect(resolveRegionVisibility('gresik', 'surabaya')).toBe(false);
  });
});
