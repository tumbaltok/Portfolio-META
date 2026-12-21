import * as THREE from 'three';
import type { QualityBudget } from '../../core/qualityProfile';
import { REGIONAL_ALLOCATIONS } from '../../domain/umbulanSystemData';
import type { SystemHydraulicSnapshot } from '../../simulation/hydraulicEngine';
import type { IndustrialMaterialLibrary } from '../materials';
import {
  BoltInstanceCollector,
  buildDismantlingJointX,
  buildElectromagneticFlowmeterX,
  buildFlangedPipeX,
  buildMotorizedButterflyValveX,
  tagInspectionNode,
  type ButterflyValveRig,
} from '../mechanicalPrimitives';

export interface ZoneHilirController {
  readonly group: THREE.Group;
  readonly pickTargets: THREE.Object3D[];
  update: (elapsed: number, snapshot: SystemHydraulicSnapshot) => void;
}

/**
 * Builds Zone 4 — HILIR: CUSTODY TRANSFER & DISTRIBUSI REGIONAL (KM 2.5 – 97.0 Giri Gresik):
 * HL-RM Custody Transfer Rumah Meter Chamber (BFV, Y-Strainer, Magmeter, Pilot PRV/FCV, Bypass, RTU),
 * HL-RS Glass-Fused-to-Steel (GFS / Permastore) Bolted Cylindrical Balancing Reservoir + Re-Chlorination,
 * HL-JD 6-Branch Regional Distribution Manifold (JDU) for 5 Kab/Kota PDAM + PIER Industrial Estate.
 */
export function buildZoneHilir(
  mats: IndustrialMaterialLibrary,
  budget: QualityBudget,
  bolts: BoltInstanceCollector
): ZoneHilirController {
  const group = new THREE.Group();
  group.name = 'Zone04_HilirDistribusi';
  const pickTargets: THREE.Object3D[] = [];

  // Downstream terminal concrete apron (X = +23.2 .. +44.2, top Y = +0.25)
  const hilirSlab = new THREE.Mesh(
    new THREE.BoxGeometry(21.2, 0.25, 12.5),
    mats.concreteStructural
  );
  hilirSlab.position.set(33.8, 0.125, -0.2);
  hilirSlab.receiveShadow = true;
  group.add(hilirSlab);

  // =========================================================================
  // HL-RM: Chamber Rumah Meter Custody Transfer (RM 01 – RM 18) @ X = +27.2
  // =========================================================================
  const rmGroup = new THREE.Group();

  // Cutaway concrete metering chamber walls
  const rmChamberShell = new THREE.Mesh(
    new THREE.BoxGeometry(6.8, 2.05, 3.6),
    mats.concreteCutawayShell
  );
  rmChamberShell.position.set(27.2, 1.28, 0.0);
  rmGroup.add(rmChamberShell);

  // Continuous Custody Transfer Metering Mechanical Train along Z=0, Y=1.15:
  // 1) Inlet Pipe + Inlet Butterfly Isolation Valve (X = 24.4 .. 25.2)
  const rmInletSpool = buildFlangedPipeX({
    length: 1.2,
    radius: 0.32,
    mats,
    budget,
    bolts,
    worldOrigin: new THREE.Vector3(24.3, 1.15, 0.0),
  });
  rmInletSpool.position.set(24.3, 1.15, 0.0);
  rmGroup.add(rmInletSpool);

  const rmInletBfv = buildMotorizedButterflyValveX(0.32, mats, budget);
  rmInletBfv.group.position.set(25.1, 1.15, 0.0);
  rmGroup.add(rmInletBfv.group);

  // 2) Flanged Y-Strainer / Basket Strainer (X = 25.95)
  const strainerBody = buildFlangedPipeX({
    length: 0.95,
    radius: 0.33,
    mats,
    budget,
    bolts,
    worldOrigin: new THREE.Vector3(25.95, 1.15, 0.0),
  });
  strainerBody.position.set(25.95, 1.15, 0.0);
  rmGroup.add(strainerBody);

  const yPocket = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.22, 0.72, 16),
    mats.ksbPumpRoyalBlue
  );
  yPocket.rotation.z = -Math.PI / 4;
  yPocket.position.set(26.05, 0.78, 0.0);
  rmGroup.add(yPocket);

  // 3) Custody-Transfer Electromagnetic Flowmeter (X = 27.1)
  const magMeter = buildElectromagneticFlowmeterX(0.31, mats, budget);
  magMeter.position.set(27.1, 1.15, 0.0);
  rmGroup.add(magMeter);

  // 4) Globe-Pattern Pilot-Operated Motorized PRV / FCV (X = 28.35)
  const prvGlobe = new THREE.Mesh(
    new THREE.SphereGeometry(0.44, budget.radialSegmentsHigh, 16),
    mats.ksbPumpRoyalBlue
  );
  prvGlobe.position.set(28.35, 1.15, 0.0);
  rmGroup.add(prvGlobe);

  const prvDiaphragmBonnet = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.26, 0.24, 18),
    mats.flangeForgedSteel
  );
  prvDiaphragmBonnet.position.set(28.35, 1.65, 0.0);
  rmGroup.add(prvDiaphragmBonnet);

  const prvActuator = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.12, 0.38, 14),
    mats.motorTealIndustrial
  );
  prvActuator.position.set(28.35, 1.96, 0.0);
  rmGroup.add(prvActuator);

  // Upstream & Downstream Pressure Transmitters flanking PRV
  for (const px of [27.8, 28.9]) {
    const ptStem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.02, 0.34, 8),
      mats.stainlessSteel
    );
    ptStem.position.set(px, 1.55, 0.0);
    rmGroup.add(ptStem);

    const ptGauge = new THREE.Mesh(
      new THREE.CylinderGeometry(0.075, 0.075, 0.05, 14),
      mats.safetyYellow
    );
    ptGauge.rotation.x = Math.PI / 2;
    ptGauge.position.set(px, 1.74, 0.0);
    rmGroup.add(ptGauge);
  }

  // 5) Tie-Rod Dismantling Joint & Outlet Spool (X = 29.45 .. 30.8)
  const rmDj = buildDismantlingJointX(
    0.31,
    0.65,
    mats,
    budget,
    bolts,
    new THREE.Vector3(29.45, 1.15, 0.0)
  );
  rmDj.position.set(29.45, 1.15, 0.0);
  rmGroup.add(rmDj);

  const rmOutletSpool = buildFlangedPipeX({
    length: 1.9,
    radius: 0.31,
    mats,
    budget,
    bolts,
    worldOrigin: new THREE.Vector3(30.75, 1.15, 0.0),
  });
  rmOutletSpool.position.set(30.75, 1.15, 0.0);
  rmGroup.add(rmOutletSpool);

  // 6) Sealed Calibration Bypass U-Loop on +Z side (Z = +1.15)
  const bypassMain = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 4.6, 14),
    mats.pipeBlueSteel
  );
  bypassMain.rotation.z = Math.PI / 2;
  bypassMain.position.set(27.2, 1.15, 1.15);
  rmGroup.add(bypassMain);

  for (const bx of [24.9, 29.5]) {
    const leg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 1.15, 12),
      mats.pipeBlueSteel
    );
    leg.rotation.x = Math.PI / 2;
    leg.position.set(bx, 1.15, 0.57);
    rmGroup.add(leg);
  }

  const sealedBypassWheel = new THREE.Mesh(
    new THREE.TorusGeometry(0.14, 0.024, 8, 16),
    mats.safetyOrange
  );
  sealedBypassWheel.position.set(27.2, 1.48, 1.15);
  rmGroup.add(sealedBypassWheel);

  // 7) Schneider RTU Telemetry & Fiber-Optic Cabinet (-Z wall)
  const rtuCabinet = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 1.42, 0.42),
    mats.cabinetLightGrey
  );
  rtuCabinet.position.set(27.2, 1.15, -1.35);
  rmGroup.add(rtuCabinet);

  const rtuLed = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 0.14, 0.04),
    mats.schneiderGreen
  );
  rtuLed.position.set(27.2, 1.56, -1.12);
  rmGroup.add(rtuLed);

  tagInspectionNode(rmGroup, 'rumah-meter-chamber');
  group.add(rmGroup);
  pickTargets.push(rmGroup);

  // =========================================================================
  // HL-RS: Glass-Fused-to-Steel (GFS / Permastore) Balancing Reservoir @ X = +34.2, Z = -2.2
  // =========================================================================
  const resGroup = new THREE.Group();

  // Concrete circular ring-beam foundation
  const tankFoundation = new THREE.Mesh(
    new THREE.CylinderGeometry(2.85, 2.95, 0.42, budget.radialSegmentsHigh),
    mats.concreteStructural
  );
  tankFoundation.position.set(34.2, 0.46, -2.35);
  resGroup.add(tankFoundation);

  // Cobalt-Blue Enamel Glass-Fused-to-Steel Bolted Cylindrical Shell (matching images/pdam.webp!)
  const tankRadius = 2.65;
  const tankHeight = 3.85;
  const gfsShell = new THREE.Mesh(
    new THREE.CylinderGeometry(tankRadius, tankRadius, tankHeight, budget.radialSegmentsHigh),
    mats.gfsCobaltTank
  );
  gfsShell.position.set(34.2, 0.67 + tankHeight / 2, -2.35);
  gfsShell.castShadow = budget.enableShadows;
  resGroup.add(gfsShell);

  // Instanced horizontal bolted panel seam rings on GFS Permastore tank
  for (let tier = 1; tier <= 3; tier++) {
    const seamY = 0.67 + (tier / 4) * tankHeight;
    bolts.addBoltRingY(new THREE.Vector3(34.2, seamY, -2.35), tankRadius + 0.02, 28, 0.85);
  }

  // Conical Steel Tank Roof + Screened Mushroom Breather Vent
  const tankRoof = new THREE.Mesh(
    new THREE.ConeGeometry(tankRadius + 0.08, 0.72, budget.radialSegmentsHigh),
    mats.actuatorDarkGrey
  );
  tankRoof.position.set(34.2, 0.67 + tankHeight + 0.36, -2.35);
  resGroup.add(tankRoof);

  const mushroomVent = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.16, 0.25, 16),
    mats.stainlessSteel
  );
  mushroomVent.position.set(34.2, 0.67 + tankHeight + 0.82, -2.35);
  resGroup.add(mushroomVent);

  // Internal Dynamic Balancing Water Volume (visible in Cutaway/X-Ray!)
  const gfsWaterMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(tankRadius * 0.94, tankRadius * 0.94, 3.1, 24),
    mats.treatedWaterCore
  );
  gfsWaterMesh.position.set(34.2, 2.25, -2.35);
  resGroup.add(gfsWaterMesh);

  // External Blue Swan-Neck Inlet Riser & Overflow Pipes (matching images/pdam.webp!)
  const riserPipe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.22, 3.95, 16),
    mats.pipeBlueSteel
  );
  riserPipe.position.set(31.35, 2.55, -2.35);
  resGroup.add(riserPipe);

  const overflowPipe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.18, 3.85, 16),
    mats.pipeBlueSteel
  );
  overflowPipe.position.set(37.05, 2.5, -2.35);
  resGroup.add(overflowPipe);

  // Trunk tie-in pipe running along Z=0 past reservoir (X = 31.7 .. 38.4)
  const resBypassTrunk = buildFlangedPipeX({
    length: 6.7,
    radius: 0.31,
    mats,
    budget,
    cutaway: true,
    bolts,
    worldOrigin: new THREE.Vector3(35.05, 1.15, 0.0),
  });
  resBypassTrunk.position.set(35.05, 1.15, 0.0);
  resGroup.add(resBypassTrunk);

  // External Galvanized Caged Inspection Ladder on front face of GFS Tank
  for (const lx of [-0.18, 0.18]) {
    const rail = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.022, 4.1, 8),
      mats.stainlessSteel
    );
    rail.position.set(34.2 + lx, 2.68, 0.36);
    resGroup.add(rail);
  }
  for (let h = 0; h < 5; h++) {
    const hoop = new THREE.Mesh(
      new THREE.TorusGeometry(0.26, 0.016, 6, 14),
      mats.stainlessSteel
    );
    hoop.rotation.x = Math.PI / 2;
    hoop.position.set(34.2, 2.0 + h * 0.62, 0.54);
    resGroup.add(hoop);
  }

  // Trimming Re-Chlorination Dosing Unit beside reservoir
  const trimTank = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.32, 0.95, 16),
    mats.chemicalTankHdpe
  );
  trimTank.position.set(37.4, 0.72, -0.8);
  resGroup.add(trimTank);

  tagInspectionNode(resGroup, 'gfs-reservoir');
  group.add(resGroup);
  pickTargets.push(resGroup);

  // =========================================================================
  // HL-JD: Manifold Jaringan Distribusi Utama (JDU) 5 Wilayah + PIER @ X = +40.5
  // =========================================================================
  const manifoldGroup = new THREE.Group();

  // Transverse Distribution Header along Z (-2.8 to +2.8) at X = +38.8
  const distHeaderZ = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.36, 5.8, budget.radialSegmentsHigh),
    mats.pipeBlueSteel
  );
  distHeaderZ.rotation.x = Math.PI / 2;
  distHeaderZ.position.set(38.8, 1.15, 0.0);
  manifoldGroup.add(distHeaderZ);

  // Concrete header saddle supports
  for (const sz of [-2.4, 0.0, 2.4]) {
    const saddle = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.75, 0.55),
      mats.concreteStructural
    );
    saddle.position.set(38.8, 0.62, sz);
    manifoldGroup.add(saddle);
  }

  // 6 Regional Metered Feeder Branches (Sidoarjo, Surabaya, Gresik, Kab Pasuruan, PIER/PTAB, Kota Pasuruan)
  const branchValves: ButterflyValveRig[] = [];
  const branchGlowRings: THREE.Mesh[] = [];
  const zOffsets = [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5];

  REGIONAL_ALLOCATIONS.forEach((reg, idx) => {
    const bz = zOffsets[idx] ?? 0;
    const radius = reg.allocationLps >= 1000 ? 0.22 : reg.allocationLps >= 280 ? 0.17 : 0.14;

    const feeder = buildFlangedPipeX({
      length: 3.6,
      radius,
      mats,
      budget,
      bolts,
      worldOrigin: new THREE.Vector3(40.9, 1.15, bz),
    });
    feeder.position.set(40.9, 1.15, bz);
    manifoldGroup.add(feeder);

    const bfv = buildMotorizedButterflyValveX(radius, mats, budget);
    bfv.group.position.set(39.75, 1.15, bz);
    manifoldGroup.add(bfv.group);
    branchValves.push(bfv);

    const mag = buildElectromagneticFlowmeterX(radius * 0.95, mats, budget);
    mag.position.set(41.2, 1.15, bz);
    manifoldGroup.add(mag);

    const ringMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(reg.colorHex),
      emissive: new THREE.Color(reg.colorHex),
      emissiveIntensity: 0.7,
      roughness: 0.25,
    });
    const colorCollar = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 1.34, 0.035, 8, 18),
      ringMat
    );
    colorCollar.rotation.y = Math.PI / 2;
    colorCollar.position.set(42.65, 1.15, bz);
    manifoldGroup.add(colorCollar);
    branchGlowRings.push(colorCollar);
  });

  tagInspectionNode(manifoldGroup, 'regional-manifold');
  group.add(manifoldGroup);
  pickTargets.push(manifoldGroup);

  function update(_elapsed: number, snapshot: SystemHydraulicSnapshot): void {
    // Scale GFS Balancing Reservoir internal water height
    const fillNorm = snapshot.gfsReservoirFillPct / 100; // 0.30..0.94
    const targetH = 3.55 * fillNorm;
    gfsWaterMesh.scale.y = targetH / 3.1;
    gfsWaterMesh.position.y = 0.68 + targetH / 2;

    // Rumah Meter & JDU branch valves respond to system delivery state
    const open = snapshot.totalDeliveredLps > 0;
    rmInletBfv.discMesh.rotation.y = open ? 0 : Math.PI * 0.44;

    branchValves.forEach((v, idx) => {
      const regFlow = snapshot.regions[idx]?.actualLps ?? 0;
      v.discMesh.rotation.y = regFlow > 0 ? 0 : Math.PI * 0.44;
      const ring = branchGlowRings[idx];
      if (ring) {
        const mat = ring.material as THREE.MeshStandardMaterial;
        mat.emissiveIntensity = regFlow > 0 ? 0.75 : 0.1;
      }
    });
  }

  return { group, pickTargets, update };
}
