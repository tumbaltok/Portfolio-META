import * as THREE from 'three';
import type { QualityBudget } from '../../core/qualityProfile';
import type { SystemHydraulicSnapshot } from '../../simulation/hydraulicEngine';
import type { IndustrialMaterialLibrary } from '../materials';
import {
  BoltInstanceCollector,
  buildDismantlingJointX,
  buildFlangedPipeX,
  buildFlangedReducerX,
  buildKsbSplitCasePumpWithLod,
  buildMotorizedButterflyValveX,
  buildSwingCheckValveX,
  tagInspectionNode,
  type ButterflyValveRig,
  type KsbPumpAssemblyRig,
} from '../mechanicalPrimitives';

export interface ZoneTransmisiController {
  readonly group: THREE.Group;
  readonly pickTargets: THREE.Object3D[];
  update: (dt: number, elapsed: number, snapshot: SystemHydraulicSnapshot) => void;
}

/**
 * Builds Zone 3 — TRANSMISI REGIONAL 97 KM & KONTROL (KM 0.40 – 88.0):
 * TR-01 Multi-Layer Coated Carbon Steel Pipeline (DN 1800->1200), Dismantling Joint & ICCP Post,
 * TR-02 High-Point Double-Orifice Air Release Valve & Low-Point Washout Blow-Off Chamber,
 * TR-03 Cutaway TBM Microtunneling Underpass Crossing Beneath Highway Toll Embankment,
 * TR-04 Downstream Booster Pump Station (5x250 L/s KSB) + Fiber-Optic SCADA Spine.
 */
export function buildZoneTransmisi(
  mats: IndustrialMaterialLibrary,
  budget: QualityBudget,
  bolts: BoltInstanceCollector
): ZoneTransmisiController {
  const group = new THREE.Group();
  group.name = 'Zone03_TransmisiKontrol97Km';
  const pickTargets: THREE.Object3D[] = [];

  // Corridor ground apron (X = -3.2 .. +23.2, base top Y = +0.4)
  const corridorSlab = new THREE.Mesh(
    new THREE.BoxGeometry(26.6, 0.4, 11.5),
    mats.concreteStructural
  );
  corridorSlab.position.set(10.0, 0.2, 0.0);
  corridorSlab.receiveShadow = true;
  group.add(corridorSlab);

  // Continuous Single-Mode Fiber Optic SCADA Backbone Conduit running parallel to pipe
  const foConduit = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.045, 26.2, 10),
    mats.safetyOrange
  );
  foConduit.rotation.z = Math.PI / 2;
  foConduit.position.set(10.0, 0.58, -1.45);
  group.add(foConduit);

  // =========================================================================
  // TR-01: Multi-Layer Carbon Steel Pipe Anatomy, Dismantling Joint & ICCP @ X = +1.2
  // =========================================================================
  const pipeAnatomyGroup = new THREE.Group();

  // Concrete pipe saddles along segment
  for (const sx of [-2.0, 0.2, 2.6, 4.4]) {
    const saddle = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.72, 1.35),
      mats.concreteStructural
    );
    saddle.position.set(sx, 0.76, 0.0);
    pipeAnatomyGroup.add(saddle);
  }

  // Peeled telescopic 4-Layer Pipe Anatomy Display (-2.8 -> +1.6):
  // 1) Outer Black 3LPE Anti-Corrosion Coating
  const layer3Lpe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.51, 0.51, 1.8, budget.radialSegmentsHigh),
    mats.pipeExternal3Lpe
  );
  layer3Lpe.rotation.z = Math.PI / 2;
  layer3Lpe.position.set(-2.1, 1.45, 0.0);
  pipeAnatomyGroup.add(layer3Lpe);

  // 2) Blue Structural Carbon Steel Wall (API 5L / AWWA C200)
  const layerSteel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.48, 0.48, 2.2, budget.radialSegmentsHigh),
    mats.pipeCutawayShell
  );
  layerSteel.rotation.z = Math.PI / 2;
  layerSteel.position.set(-0.6, 1.45, 0.0);
  pipeAnatomyGroup.add(layerSteel);

  // 3) Internal White Food-Grade Cement-Mortar Lining
  const layerMortar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.445, 0.445, 1.8, budget.radialSegmentsHigh),
    mats.pipeMortarLining
  );
  layerMortar.rotation.z = Math.PI / 2;
  layerMortar.position.set(0.6, 1.45, 0.0);
  pipeAnatomyGroup.add(layerMortar);

  // 4) Internal Pressurized Treated Water Core
  const waterCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.4, 0.4, 5.8, 18),
    mats.treatedWaterCore
  );
  waterCore.rotation.z = Math.PI / 2;
  waterCore.position.set(0.0, 1.45, 0.0);
  pipeAnatomyGroup.add(waterCore);

  // Tie-Rod Dismantling Joint + Diameter Step Reducer (DN 1800 -> DN 1600 -> DN 1400)
  const trunkDj = buildDismantlingJointX(
    0.45,
    0.85,
    mats,
    budget,
    bolts,
    new THREE.Vector3(2.05, 1.45, 0.0)
  );
  trunkDj.position.set(2.05, 1.45, 0.0);
  pipeAnatomyGroup.add(trunkDj);

  const stepReducer = buildFlangedReducerX(0.45, 0.39, 1.1, false, mats, budget);
  stepReducer.position.set(3.15, 1.45, 0.0);
  pipeAnatomyGroup.add(stepReducer);

  const midPipe = buildFlangedPipeX({
    length: 1.5,
    radius: 0.39,
    mats,
    budget,
    bolts,
    worldOrigin: new THREE.Vector3(4.45, 1.45, 0.0),
  });
  midPipe.position.set(4.45, 1.45, 0.0);
  pipeAnatomyGroup.add(midPipe);

  // Impressed Current Cathodic Protection (ICCP) Transformer-Rectifier Post & Anode Lead
  const iccpPost = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.07, 1.65, 12),
    mats.safetyYellow
  );
  iccpPost.position.set(0.4, 1.22, 1.65);
  pipeAnatomyGroup.add(iccpPost);

  const iccpBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.48, 0.58, 0.28),
    mats.cabinetLightGrey
  );
  iccpBox.position.set(0.4, 1.72, 1.65);
  pipeAnatomyGroup.add(iccpBox);

  const iccpLed = new THREE.Mesh(
    new THREE.SphereGeometry(0.045, 8, 8),
    mats.schneiderGreen
  );
  iccpLed.position.set(0.4, 2.06, 1.65);
  pipeAnatomyGroup.add(iccpLed);

  tagInspectionNode(pipeAnatomyGroup, 'transmission-pipe-iccp');
  group.add(pipeAnatomyGroup);
  pickTargets.push(pipeAnatomyGroup);

  // =========================================================================
  // TR-02: Chamber Katup Udara (Double-Orifice Air Valve) & Katup Penguras (Washout) @ X = +7.2
  // =========================================================================
  const valveChambersGroup = new THREE.Group();

  const crestPipe = buildFlangedPipeX({
    length: 5.0,
    radius: 0.39,
    mats,
    budget,
    cutaway: true,
    bolts,
    worldOrigin: new THREE.Vector3(7.7, 1.45, 0.0),
  });
  crestPipe.position.set(7.7, 1.45, 0.0);
  valveChambersGroup.add(crestPipe);

  // Cutaway Reinforced Concrete Valve Chamber Box
  const chamberBox = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 2.15, 2.6),
    mats.concreteCutawayShell
  );
  chamberBox.position.set(7.3, 1.48, 0.0);
  valveChambersGroup.add(chamberBox);

  // 1) High-Point Tee Riser + Isolating Gate Valve + Twin-Body Double-Orifice Air Release Valve
  const airRiser = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 0.62, 14),
    mats.pipeBlueSteel
  );
  airRiser.position.set(6.5, 2.05, 0.0);
  valveChambersGroup.add(airRiser);

  const airIsoFlange = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.22, 0.06, 14),
    mats.flangeForgedSteel
  );
  airIsoFlange.position.set(6.5, 2.36, 0.0);
  valveChambersGroup.add(airIsoFlange);

  // Twin float chambers (large kinetic orifice + small automatic micro-bubble orifice)
  for (const dx of [-0.14, 0.14]) {
    const floatBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.11, 0.42, 14),
      mats.ksbPumpRoyalBlue
    );
    floatBody.position.set(6.5 + dx, 2.62, 0.0);
    valveChambersGroup.add(floatBody);
  }
  const airVentCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.12, 0.12, 14),
    mats.safetyYellow
  );
  airVentCap.position.set(6.5, 2.9, 0.0);
  valveChambersGroup.add(airVentCap);

  // Line Sectionalizing Motorized Butterfly Valve inside chamber
  const lineBfv = buildMotorizedButterflyValveX(0.39, mats, budget);
  lineBfv.group.position.set(7.45, 1.45, 0.0);
  valveChambersGroup.add(lineBfv.group);

  // 2) Low-Point Tangential Washout / Blow-Off Branch + Gate Valve + Outfall Basin (+Z)
  const washoutBranch = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.15, 1.95, 14),
    mats.pipeBlueSteel
  );
  washoutBranch.rotation.x = Math.PI / 2;
  washoutBranch.position.set(8.35, 0.95, 1.05);
  valveChambersGroup.add(washoutBranch);

  const washoutWheel = new THREE.Mesh(
    new THREE.TorusGeometry(0.16, 0.025, 8, 16),
    mats.safetyOrange
  );
  washoutWheel.rotation.x = Math.PI / 2;
  washoutWheel.position.set(8.35, 1.48, 1.55);
  valveChambersGroup.add(washoutWheel);

  const outfallBasin = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.55, 0.95),
    mats.concreteStructural
  );
  outfallBasin.position.set(8.35, 0.68, 2.25);
  valveChambersGroup.add(outfallBasin);

  tagInspectionNode(valveChambersGroup, 'air-washout-valves');
  group.add(valveChambersGroup);
  pickTargets.push(valveChambersGroup);

  // =========================================================================
  // TR-03: TBM Microtunneling Underpass Crossing (Bawah Jalan Tol & Sungai) @ X = +13.2
  // =========================================================================
  const tbmGroup = new THREE.Group();

  // Sub-surface soil embankment block + Asphalt Toll-Road Overpass Deck on top
  const earthBlock = new THREE.Mesh(
    new THREE.BoxGeometry(4.8, 2.35, 6.8),
    mats.soilSubsurface
  );
  earthBlock.position.set(13.2, 1.58, 0.0);
  // Make front half narrower so cutaway jacking tunnel is prominently visible!
  earthBlock.scale.z = 0.85;
  tbmGroup.add(earthBlock);

  const tollDeck = new THREE.Mesh(
    new THREE.BoxGeometry(5.1, 0.22, 6.4),
    mats.asphaltRoad
  );
  tollDeck.position.set(13.2, 2.86, 0.0);
  tbmGroup.add(tollDeck);

  // Highway white center lane markings & yellow crash barriers
  for (let m = -2.2; m <= 2.2; m += 1.1) {
    const laneStripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.02, 0.55),
      mats.surgeVesselWhite
    );
    laneStripe.position.set(13.2, 2.98, m);
    tbmGroup.add(laneStripe);
  }
  for (const bx of [10.8, 15.6]) {
    const crashBarrier = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.35, 6.4),
      mats.cabinetLightGrey
    );
    crashBarrier.position.set(bx, 3.12, 0.0);
    tbmGroup.add(crashBarrier);
  }

  // Segmented Reinforced Concrete Pipe-Jacking Casing Tunnel (Cutaway-capable!)
  const jackingCasing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.78, 0.78, 5.6, budget.radialSegmentsHigh),
    mats.concreteCutawayShell
  );
  jackingCasing.rotation.z = Math.PI / 2;
  jackingCasing.position.set(13.2, 1.05, 0.0);
  tbmGroup.add(jackingCasing);

  // TBM Slurry Cutterhead Shield Ring at tunnel exit portal (X = +16.0)
  const cutterShield = new THREE.Mesh(
    new THREE.CylinderGeometry(0.83, 0.83, 0.32, 24),
    mats.safetyOrange
  );
  cutterShield.rotation.z = Math.PI / 2;
  cutterShield.position.set(15.95, 1.05, 0.0);
  tbmGroup.add(cutterShield);

  const cutterSpokeRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.62, 0.055, 8, 18),
    mats.safetyYellow
  );
  cutterSpokeRing.rotation.y = Math.PI / 2;
  cutterSpokeRing.position.set(16.12, 1.05, 0.0);
  tbmGroup.add(cutterSpokeRing);

  // Internal DN 1200 Steel Carrier Pipe on Dielectric Casing Spacers inside TBM tunnel
  const carrierPipe = buildFlangedPipeX({
    length: 6.4,
    radius: 0.36,
    mats,
    budget,
    bolts,
    worldOrigin: new THREE.Vector3(13.2, 1.05, 0.0),
  });
  carrierPipe.position.set(13.2, 1.05, 0.0);
  tbmGroup.add(carrierPipe);

  for (const sx of [11.2, 12.6, 14.0, 15.4]) {
    const spacerRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.54, 0.05, 8, 16),
      mats.actuatorDarkGrey
    );
    spacerRing.rotation.y = Math.PI / 2;
    spacerRing.position.set(sx, 1.05, 0.0);
    tbmGroup.add(spacerRing);
  }

  tagInspectionNode(tbmGroup, 'tbm-microtunneling');
  group.add(tbmGroup);
  pickTargets.push(tbmGroup);

  // =========================================================================
  // TR-04: Stasiun Pompa Booster Hilir (5x250 L/s KSB) & Surge @ X = +19.4
  // =========================================================================
  const boosterGroup = new THREE.Group();

  // Suction Balancing Tank (Cutaway concrete) @ X = +17.3
  const suctionTank = new THREE.Mesh(
    new THREE.BoxGeometry(1.85, 1.85, 2.6),
    mats.concreteCutawayShell
  );
  suctionTank.position.set(17.3, 1.32, 0.0);
  boosterGroup.add(suctionTank);

  const suctionWater = new THREE.Mesh(
    new THREE.BoxGeometry(1.55, 1.25, 2.25),
    mats.treatedWaterCore
  );
  suctionWater.position.set(17.3, 1.12, 0.0);
  boosterGroup.add(suctionWater);

  // Parallel KSB Split-Case Booster Pump Trains (representing 4 Duty + 1 Standby @ 250 L/s)
  const boosterRigs: KsbPumpAssemblyRig[] = [];
  const boosterValves: ButterflyValveRig[] = [];
  for (const bz of [-1.45, 0.0, 1.45]) {
    const rig = buildKsbSplitCasePumpWithLod(0.68, mats, budget);
    rig.lod.position.set(19.5, 0.4, bz);
    boosterGroup.add(rig.lod);
    boosterRigs.push(rig);

    const chk = buildSwingCheckValveX(0.18, mats, budget);
    chk.group.position.set(20.55, 0.84, bz);
    boosterGroup.add(chk.group);

    const bfv = buildMotorizedButterflyValveX(0.18, mats, budget);
    bfv.group.position.set(21.05, 0.84, bz);
    boosterGroup.add(bfv.group);
    boosterValves.push(bfv);
  }

  // Booster Discharge Header collecting into DN 1100 trunk exiting to Zone 4
  const boosterHeaderZ = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.32, 3.6, 18),
    mats.pipeBlueSteel
  );
  boosterHeaderZ.rotation.x = Math.PI / 2;
  boosterHeaderZ.position.set(21.65, 0.95, 0.0);
  boosterGroup.add(boosterHeaderZ);

  const exitTrunk = buildFlangedPipeX({
    length: 2.2,
    radius: 0.34,
    mats,
    budget,
    bolts,
    worldOrigin: new THREE.Vector3(22.6, 1.15, 0.0),
  });
  exitTrunk.position.set(22.6, 1.15, 0.0);
  boosterGroup.add(exitTrunk);

  // Horizontal Blue Booster Surge Tank (as seen in images/pdam.webp!)
  const horizSurge = new THREE.Mesh(
    new THREE.CylinderGeometry(0.56, 0.56, 2.35, 20),
    mats.pipeBlueSteel
  );
  horizSurge.rotation.z = Math.PI / 2;
  horizSurge.position.set(20.4, 1.25, -3.15);
  boosterGroup.add(horizSurge);

  for (const dir of [-1, 1]) {
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.56, 16, 12),
      mats.pipeBlueSteel
    );
    cap.scale.set(0.45, 1, 1);
    cap.position.set(20.4 + dir * 1.17, 1.25, -3.15);
    boosterGroup.add(cap);
  }

  // Local Booster 1.000 A MCC & Fiber-Optic SCADA RTU Cabinet
  const boosterMcc = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 1.55, 0.58),
    mats.cabinetLightGrey
  );
  boosterMcc.position.set(18.0, 1.18, -3.3);
  boosterGroup.add(boosterMcc);

  tagInspectionNode(boosterGroup, 'booster-station');
  group.add(boosterGroup);
  pickTargets.push(boosterGroup);

  function update(dt: number, elapsed: number, snapshot: SystemHydraulicSnapshot): void {
    // Rotate TBM visual accent ring subtly only when flow > 0 to draw eye, keep Line BFV synced
    const valveClosedRad = ((100 - snapshot.mainValveOpenPct) / 100) * (Math.PI * 0.44);
    lineBfv.discMesh.rotation.y = valveClosedRad;

    // Pulse air valve cap during microbubble venting or vacuum intake
    const venting = snapshot.airValveState !== 'SEALED_PRESSURIZED';
    airVentCap.position.y = venting ? 2.9 + Math.sin(elapsed * 8) * 0.035 : 2.9;

    // Spin active Booster pumps
    const boosterSpeed = snapshot.capturedIntakeLps > 0 ? (snapshot.vfdFrequencyHz / 50) * 13.0 : 0;
    boosterRigs.forEach((rig, idx) => {
      const running = snapshot.boosterActivePumps > idx && snapshot.capturedIntakeLps > 0;
      if (running) {
        rig.impellerMesh.rotation.z += dt * boosterSpeed;
        rig.couplingMesh.rotation.z += dt * boosterSpeed;
      }
      const ledMat = rig.statusLed.material as THREE.MeshStandardMaterial;
      ledMat.color.setHex(running ? 0x10b981 : 0x64748b);
    });
    boosterValves.forEach((v) => {
      v.discMesh.rotation.y = snapshot.boosterActivePumps > 0 ? 0 : Math.PI * 0.42;
    });
  }

  return { group, pickTargets, update };
}
