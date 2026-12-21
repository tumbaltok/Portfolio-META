import { describe, expect, it } from 'vitest';
import {
  COMPANY_PROFILE,
  INSPECTION_NODES,
  OFFTAKE_STATIONS,
  OPERATIONAL_STAGES,
  REGIONAL_ALLOCATIONS,
} from '../src/domain/umbulanSystemData';

describe('PT Meta Adhya Tirta Umbulan Domain Dataset', () => {
  it('verifies consortium ownership totals 100% and design capacity is 4,000 L/s', () => {
    const shareSum = COMPANY_PROFILE.shareholders.reduce(
      (acc, s) => acc + s.ownershipPercent,
      0
    );
    expect(shareSum).toBe(100);
    expect(COMPANY_PROFILE.designCapacityLps).toBe(4000);
    expect(COMPANY_PROFILE.transmissionLengthKm).toBe(97);
  });

  it('covers all 4 operational stages from Hulu to Hilir in sequential order', () => {
    expect(OPERATIONAL_STAGES.map((s) => s.id)).toEqual([
      'hulu',
      'pengolahan',
      'transmisi',
      'hilir',
    ]);
  });

  it('maps 15 high-detail mechanical inspection nodes across all 4 stages', () => {
    expect(INSPECTION_NODES).toHaveLength(15);
    for (const stage of OPERATIONAL_STAGES) {
      const stageNodes = INSPECTION_NODES.filter((n) => n.stageId === stage.id);
      expect(stageNodes.length).toBeGreaterThanOrEqual(3);
      for (const node of stageNodes) {
        expect(node.mechanicalParts.length).toBeGreaterThanOrEqual(3);
        expect(Object.keys(node.technicalSpecs).length).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it('balances 18 Rumah Meter offtake design flows and regional allocations to 4,000 L/s', () => {
    expect(OFFTAKE_STATIONS).toHaveLength(18);
    expect(OFFTAKE_STATIONS[0]?.km).toBe(2.5);
    expect(OFFTAKE_STATIONS[17]?.km).toBe(97.0);

    const sumOfftakeLps = OFFTAKE_STATIONS.reduce((s, o) => s + o.designFlowLps, 0);
    const sumRegionalLps = REGIONAL_ALLOCATIONS.reduce(
      (s, r) => s + r.allocationLps,
      0
    );

    expect(sumOfftakeLps).toBe(4000);
    expect(sumRegionalLps).toBe(4000);
  });
});
