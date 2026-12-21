import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
  QUALITY_BUDGETS,
  resolveRenderPixelRatio,
  selectQualityBudget,
} from '../src/core/qualityProfile';
import { computeHydraulicSnapshot, DEFAULT_CONTROLS } from '../src/simulation/hydraulicEngine';
import { createIndustrialMaterialLibrary } from '../src/world/materials';
import { BoltInstanceCollector } from '../src/world/mechanicalPrimitives';
import { projectNdcToViewport } from '../src/world/umbulanWorldController';
import { buildZoneHilir } from '../src/world/zones/buildZoneHilir';
import { buildZoneHulu } from '../src/world/zones/buildZoneHulu';
import { buildZonePengolahan } from '../src/world/zones/buildZonePengolahan';
import { buildZoneTransmisi } from '../src/world/zones/buildZoneTransmisi';

describe('3D Mechanical Scene Graph, LOD & Performance Profile', () => {
  it('selects appropriate quality tier and clamps DPR safely', () => {
    expect(
      selectQualityBudget({ hardwareConcurrency: 2, deviceMemoryGb: 2 }).tier
    ).toBe('low');
    expect(
      selectQualityBudget({
        hardwareConcurrency: 4,
        deviceMemoryGb: 8,
        isMobileViewport: true,
      }).tier
    ).toBe('balanced');
    expect(
      selectQualityBudget({
        hardwareConcurrency: 12,
        deviceMemoryGb: 16,
        isMobileViewport: false,
        prefersReducedMotion: false,
      }).tier
    ).toBe('high');

    expect(resolveRenderPixelRatio(QUALITY_BUDGETS.balanced, 3.0)).toBe(1.4);
  });

  it('constructs all 15 tagged 3D mechanical assemblies, instanced bolts, LODs, and X-Ray materials', () => {
    const budget = QUALITY_BUDGETS.balanced;
    const mats = createIndustrialMaterialLibrary();
    const bolts = new BoltInstanceCollector();

    const z1 = buildZoneHulu(mats, budget, bolts);
    const z2 = buildZonePengolahan(mats, budget, bolts);
    const z3 = buildZoneTransmisi(mats, budget, bolts);
    const z4 = buildZoneHilir(mats, budget, bolts);

    const allTargets = [
      ...z1.pickTargets,
      ...z2.pickTargets,
      ...z3.pickTargets,
      ...z4.pickTargets,
    ];
    expect(allTargets).toHaveLength(15);
    expect(bolts.count).toBeGreaterThan(150);

    const boltMesh = bolts.buildInstancedMesh(mats.boltChromateSteel);
    expect(boltMesh).toBeInstanceOf(THREE.InstancedMesh);

    // Verify THREE.LOD exists in pump zones
    let lodCount = 0;
    z2.group.traverse((obj) => {
      if (obj instanceof THREE.LOD) lodCount++;
    });
    z3.group.traverse((obj) => {
      if (obj instanceof THREE.LOD) lodCount++;
    });
    expect(lodCount).toBeGreaterThanOrEqual(7);

    // Verify Cutaway / X-Ray toggles shell transparency
    mats.setCutawayMode(true);
    expect(mats.pipeCutawayShell.transparent).toBe(true);
    expect(mats.pipeCutawayShell.opacity).toBeLessThan(0.5);
    mats.setCutawayMode(false);
    expect(mats.pipeCutawayShell.transparent).toBe(false);

    // Run live simulation update across all 4 zones without errors
    const snap = computeHydraulicSnapshot(DEFAULT_CONTROLS, 1.0);
    z1.update(1.0, snap);
    z2.update(0.016, 1.0, snap);
    z3.update(0.016, 1.0, snap);
    z4.update(1.0, snap);

    mats.dispose();
  });

  it('projects NDC coordinates into viewport pixels accurately', () => {
    expect(projectNdcToViewport(0, 0, 0.5, 1280, 720)).toEqual({
      x: 640,
      y: 360,
      visible: true,
    });
    expect(projectNdcToViewport(0, 0, 1.4, 1280, 720).visible).toBe(false);
  });
});
