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
  buildSafetyHandrailSegment,
  buildSwingCheckValveX,
  tagInspectionNode,
  type ButterflyValveRig,
  type CheckValveRig,
  type KsbPumpAssemblyRig,
} from '../mechanicalPrimitives';

export interface ZonePengolahanController {
  readonly group: THREE.Group;
  readonly pickTargets: THREE.Object3D[];
  update: (dt: number, elapsed: number, snapshot: SystemHydraulicSnapshot) => void;
}

/**
 * Builds Zone 2 — PENGOLAHAN & PEMOMPAAN UTAMA (KM 0.05 – 0.40):
 * PG-01 Chlorination Dosing Skid & Cutaway Helical Static Mixer,
 * PG-02 Sunken Main Pump Hall (KSB RDLO 350-575B, Check/BFV Valves, Dismantling Joints, 16T EOT Crane),
 * PG-03 Mezzanine 1.000 A MCC, VFD & Schneider PLC Gallery,
 * PG-04 White Vertical Domed Hydropneumatic Surge Vessel & Air Compressor Skid.
 */
export function buildZonePengolahan(
  mats: IndustrialMaterialLibrary,
  budget: QualityBudget,
  bolts: BoltInstanceCollector
): ZonePengolahanController {
  const group = new THREE.Group();
  group.name = 'Zone02_PengolahanPompaUtama';
  const pickTargets: THREE.Object3D[] = [];

  // Plant floor foundation slab (+1.0m top surface)
  const plantSlab = new THREE.Mesh(
    new THREE.BoxGeometry(20.5, 1.0, 13.5),
    mats.concreteStructural
  );
  plantSlab.position.set(-13.0, 0.5, -0.4);
  plantSlab.receiveShadow = true;
  group.add(plantSlab);

  // =========================================================================
  // PG-01: Skid Disinfeksi Klorinasi, Helical Static Mixer & Clearwell @ X = -20.0
  // =========================================================================
  const chlorGroup = new THREE.Group();

  // Cutaway Helical Static In-Line Mixer Spool on main DN 1800 trunk (-22.8 -> -17.6)
  const mixerSpool = buildFlangedPipeX({
    length: 5.1,
    radius: 0.46,
    mats,
    budget,
    cutaway: true,
    bolts,
    worldOrigin: new THREE.Vector3(-20.2, 2.0, 0.0),
  });
  mixerSpool.position.set(-20.2, 2.0, 0.0);
  chlorGroup.add(mixerSpool);

  // Internal 4-element SS316L Helical Static Mixer blades inside spool (visible in X-Ray!)
  const helixBlades: THREE.Mesh[] = [];
  for (let h = 0; h < 4; h++) {
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.72, 0.045),
      mats.stainlessSteel
    );
    blade.position.set(-21.3 + h * 0.75, 2.0, 0.0);
    blade.rotation.x = (h % 2 === 0 ? 1 : -1) * (Math.PI / 3.2);
    chlorGroup.add(blade);
    helixBlades.push(blade);
  }

  // Chemical Dosing Skid Bund @ Z = -2.4
  const bund = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 0.25, 2.1),
    mats.concreteStructural
  );
  bund.position.set(-20.2, 1.12, -2.4);
  chlorGroup.add(bund);

  // Twin Chemical Storage Tanks (NaOCl / Chlorine solution)
  for (const dx of [-0.85, 0.35]) {
    const tank = new THREE.Mesh(
      new THREE.CylinderGeometry(0.48, 0.48, 1.45, 20),
      mats.chemicalTankHdpe
    );
    tank.position.set(-20.2 + dx, 1.96, -2.5);
    chlorGroup.add(tank);

    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.48, 0.16, 20),
      mats.actuatorDarkGrey
    );
    cap.position.set(-20.2 + dx, 2.75, -2.5);
    chlorGroup.add(cap);
  }

  // Dual Diaphragm Metering Dosing Pumps + Injection Quill line to main pipe
  for (const dz of [-1.75, -1.48]) {
    const dPump = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.28, 0.22),
      mats.ksbPumpRoyalBlue
    );
    dPump.position.set(-19.1, 1.4, dz);
    chlorGroup.add(dPump);
  }

  const dosingLine = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.035, 1.85, 10),
    mats.stainlessSteel
  );
  dosingLine.rotation.x = Math.PI / 2;
  dosingLine.position.set(-21.6, 2.38, -0.95);
  chlorGroup.add(dosingLine);

  const injectionQuill = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.07, 0.42, 12),
    mats.safetyYellow
  );
  injectionQuill.position.set(-21.6, 2.52, 0.0);
  chlorGroup.add(injectionQuill);

  // Online Water Quality Analyzer Panel (pH, NTU, TDS, Free Residual Cl2)
  const analyzerPanel = new THREE.Mesh(
    new THREE.BoxGeometry(0.9, 1.35, 0.35),
    mats.cabinetLightGrey
  );
  analyzerPanel.position.set(-18.2, 1.8, 2.2);
  chlorGroup.add(analyzerPanel);

  const analyzerDisplay = new THREE.Mesh(
    new THREE.BoxGeometry(0.66, 0.42, 0.04),
    mats.schneiderGreen
  );
  analyzerDisplay.position.set(-18.2, 2.05, 2.39);
  chlorGroup.add(analyzerDisplay);

  tagInspectionNode(chlorGroup, 'chlorination-mixer');
  group.add(chlorGroup);
  pickTargets.push(chlorGroup);

  // =========================================================================
  // PG-02: Stasiun Pompa Utama KSB RDLO 350-575B (9x500 L/s) @ X = -12.5
  // =========================================================================
  const pumpHallGroup = new THREE.Group();

  // Suction Distribution Manifold Header DN 1800 along front side (Z = +2.55, X = -17.2 .. -8.2)
  const suctionManifold = buildFlangedPipeX({
    length: 9.2,
    radius: 0.44,
    mats,
    budget,
    bolts,
    worldOrigin: new THREE.Vector3(-12.6, 1.55, 2.55),
  });
  suctionManifold.position.set(-12.6, 1.55, 2.55);
  pumpHallGroup.add(suctionManifold);

  // Discharge Collector Manifold Header DN 1800 along rear side (Z = -1.95, X = -17.0 .. -7.6)
  const dischargeManifold = buildFlangedPipeX({
    length: 9.6,
    radius: 0.46,
    mats,
    budget,
    cutaway: true,
    bolts,
    worldOrigin: new THREE.Vector3(-12.3, 1.62, -1.95),
  });
  dischargeManifold.position.set(-12.3, 1.62, -1.95);
  pumpHallGroup.add(dischargeManifold);

  // Feed bend from Static Mixer (Z=0) to Suction Manifold (Z=+2.55) at X=-17.3
  const suctionFeedZ = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.42, 2.55, budget.radialSegmentsHigh),
    mats.pipeBlueSteel
  );
  suctionFeedZ.rotation.x = Math.PI / 2;
  suctionFeedZ.position.set(-17.3, 1.75, 1.28);
  pumpHallGroup.add(suctionFeedZ);

  // Return bend from Discharge Manifold (Z=-1.95) back to main corridor Z=0 at X=-7.5
  const dischargeReturnZ = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.46, 1.95, budget.radialSegmentsHigh),
    mats.pipeBlueSteel
  );
  dischargeReturnZ.rotation.x = Math.PI / 2;
  dischargeReturnZ.position.set(-7.5, 1.68, -0.97);
  pumpHallGroup.add(dischargeReturnZ);

  // Massive White Concrete Thrust Blocks anchoring manifolds (as seen in images/booster.jpeg!)
  for (const [tx, tz] of [
    [-17.3, 2.55],
    [-8.0, 2.55],
    [-17.1, -1.95],
    [-7.5, -1.95],
  ] as const) {
    const thrustBlock = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 1.15, 1.15),
      mats.cabinetLightGrey
    );
    thrustBlock.position.set(tx, 1.58, tz);
    pumpHallGroup.add(thrustBlock);
  }

  // 4 High-Detail Representative KSB RDLO Split-Case Pump Bays (representing 8 Duty + 1 Standby)
  const pumpRigs: KsbPumpAssemblyRig[] = [];
  const bayValves: ButterflyValveRig[] = [];
  const bayChecks: CheckValveRig[] = [];
  const bayXCoords = [-15.7, -13.5, -11.3, -9.1];

  bayXCoords.forEach((bx) => {
    // Rotate pump assembly 90 deg around Y so nozzles face +Z (suction) and -Z (discharge)
    // Wait: in buildKsbSplitCasePumpWithLod, motor is along -Z, pump at +Z, nozzles along +/-X!
    // Let's keep motor at +X/rear or align motor along X? No! In booster.jpeg, pump shaft is parallel
    // or perpendicular to headers — let's orient pump with nozzles connecting cleanly to Z=+2.55 & Z=-1.95:
    // By rotating pumpRig.lod.rotation.y = Math.PI / 2, nozzles (+/-X) now point along -/+Z (directly to both headers!),
    // while the Teal 450 kW motor sits neatly beside each royal-blue volute!
    const rig = buildKsbSplitCasePumpWithLod(0.84, mats, budget);
    rig.lod.rotation.y = Math.PI / 2;
    rig.lod.position.set(bx - 0.55, 1.0, 0.35);
    pumpHallGroup.add(rig.lod);
    pumpRigs.push(rig);

    // Suction branch (from Z=+2.55 header -> Eccentric Reducer -> Pump +Z nozzle at Z=0.35)
    const sucReducer = buildFlangedReducerX(0.28, 0.2, 0.55, true, mats, budget);
    sucReducer.rotation.y = Math.PI / 2;
    sucReducer.position.set(bx + 0.05, 1.44, 1.72);
    pumpHallGroup.add(sucReducer);

    // Discharge branch (from Pump -Z nozzle -> Swing Check Valve -> Motorized BFV -> Dismantling Joint -> Z=-1.95 header)
    const chk = buildSwingCheckValveX(0.21, mats, budget);
    chk.group.rotation.y = Math.PI / 2;
    chk.group.position.set(bx + 0.05, 1.48, -0.35);
    pumpHallGroup.add(chk.group);
    bayChecks.push(chk);

    const bfv = buildMotorizedButterflyValveX(0.21, mats, budget);
    bfv.group.rotation.y = Math.PI / 2;
    bfv.group.position.set(bx + 0.05, 1.48, -0.92);
    pumpHallGroup.add(bfv.group);
    bayValves.push(bfv);

    const dj = buildDismantlingJointX(0.21, 0.42, mats, budget);
    dj.rotation.y = Math.PI / 2;
    dj.position.set(bx + 0.05, 1.48, -1.42);
    pumpHallGroup.add(dj);

    // White Local Control Station (LCS) box beside each pump (as seen in booster.jpeg)
    const lcs = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.52, 0.22),
      mats.cabinetLightGrey
    );
    lcs.position.set(bx - 1.15, 1.55, 0.9);
    pumpHallGroup.add(lcs);
  });

  // Overhead 16-Ton Yellow Single-Girder EOT Bridge Crane above Pump Hall
  for (const cx of [-17.2, -7.8]) {
    for (const cz of [-3.1, 3.2]) {
      const col = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 4.4, 0.32),
        mats.concreteStructural
      );
      col.position.set(cx, 3.2, cz);
      pumpHallGroup.add(col);
    }
  }
  for (const cz of [-3.1, 3.2]) {
    const runway = new THREE.Mesh(
      new THREE.BoxGeometry(9.8, 0.22, 0.24),
      mats.actuatorDarkGrey
    );
    runway.position.set(-12.5, 5.3, cz);
    pumpHallGroup.add(runway);
  }
  const craneGirder = new THREE.Mesh(
    new THREE.BoxGeometry(0.34, 0.38, 6.5),
    mats.safetyYellow
  );
  craneGirder.position.set(-11.8, 5.52, 0.05);
  pumpHallGroup.add(craneGirder);

  const craneTrolley = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 0.28, 0.58),
    mats.safetyOrange
  );
  craneTrolley.position.set(-11.8, 5.25, 0.35);
  pumpHallGroup.add(craneTrolley);

  tagInspectionNode(pumpHallGroup, 'main-pump-hall');
  group.add(pumpHallGroup);
  pickTargets.push(pumpHallGroup);

  // =========================================================================
  // PG-03: Mezzanine Panel MCC 1.000 A, VFD & PLC Schneider Electric @ Z = -4.3
  // =========================================================================
  const mccGroup = new THREE.Group();

  const mezzDeck = new THREE.Mesh(
    new THREE.BoxGeometry(9.6, 0.24, 2.5),
    mats.concreteStructural
  );
  mezzDeck.position.set(-12.5, 2.95, -4.35);
  mccGroup.add(mezzDeck);

  // Mezzanine support columns + orange safety handrail (matching booster.jpeg!)
  for (const mx of [-16.9, -12.5, -8.1]) {
    const mCol = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 2.0, 0.28),
      mats.concreteStructural
    );
    mCol.position.set(mx, 1.95, -3.3);
    mccGroup.add(mCol);
  }
  mccGroup.add(
    buildSafetyHandrailSegment(
      new THREE.Vector3(-17.1, 3.07, -3.18),
      new THREE.Vector3(-7.9, 3.07, -3.18),
      0.92,
      mats.safetyOrange
    )
  );

  // 9 Modular 1.000 A MCC + VFD Cubicles + Copper Busbar Top Header
  const cubicleLeds: THREE.Mesh[] = [];
  for (let c = 0; c < 9; c++) {
    const cx = -16.1 + c * 0.9;
    const cubicle = new THREE.Mesh(
      new THREE.BoxGeometry(0.82, 1.72, 0.68),
      mats.cabinetLightGrey
    );
    cubicle.position.set(cx, 3.93, -4.75);
    cubicle.castShadow = budget.enableShadows;
    mccGroup.add(cubicle);

    // VFD heat-sink dark grille
    const grille = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.42, 0.04),
      mats.actuatorDarkGrey
    );
    grille.position.set(cx, 3.58, -4.39);
    mccGroup.add(grille);

    // Live duty indicator LED bar
    const ledMat = mats.schneiderGreen.clone();
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.1, 0.05), ledMat);
    led.position.set(cx, 4.44, -4.39);
    mccGroup.add(led);
    cubicleLeds.push(led);
  }

  // Top 1.000 A Copper/Steel Busbar Trunking
  const busbarDuct = new THREE.Mesh(
    new THREE.BoxGeometry(8.2, 0.22, 0.52),
    mats.actuatorDarkGrey
  );
  busbarDuct.position.set(-12.5, 4.9, -4.75);
  mccGroup.add(busbarDuct);

  // Schneider Modicon PLC & SCADA HMI Console Desk
  const plcRack = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 1.45, 0.58),
    mats.actuatorDarkGrey
  );
  plcRack.position.set(-8.1, 3.8, -4.65);
  mccGroup.add(plcRack);

  const hmiScreen = new THREE.Mesh(
    new THREE.BoxGeometry(0.82, 0.48, 0.05),
    mats.schneiderGreen
  );
  hmiScreen.position.set(-8.1, 4.12, -4.34);
  mccGroup.add(hmiScreen);

  tagInspectionNode(mccGroup, 'mcc-vfd-plc');
  group.add(mccGroup);
  pickTargets.push(mccGroup);

  // =========================================================================
  // PG-04: Hydropneumatic Surge Vessel & Air Compressor Skid @ X = -5.5, Z = -1.7
  // =========================================================================
  const surgeGroup = new THREE.Group();

  // Main trunk header DN 1800 continuing from X=-7.5 to X=-3.2 along Z=0
  const postPumpTrunk = buildFlangedPipeX({
    length: 4.4,
    radius: 0.48,
    mats,
    budget,
    cutaway: true,
    bolts,
    worldOrigin: new THREE.Vector3(-5.4, 1.65, 0.0),
  });
  postPumpTrunk.position.set(-5.4, 1.65, 0.0);
  surgeGroup.add(postPumpTrunk);

  // Concrete cylindrical skirt pedestal (matching images/spam_umbulan_facility.jpg!)
  const pedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(1.22, 1.28, 1.35, budget.radialSegmentsHigh),
    mats.cabinetLightGrey
  );
  pedestal.position.set(-5.5, 1.68, -2.25);
  surgeGroup.add(pedestal);

  // White Vertical Domed Pressure Vessel Shell (Cutaway-capable!)
  const vesselCylinder = new THREE.Mesh(
    new THREE.CylinderGeometry(1.32, 1.32, 2.75, budget.radialSegmentsHigh),
    mats.surgeVesselWhite
  );
  vesselCylinder.position.set(-5.5, 3.72, -2.25);
  vesselCylinder.castShadow = budget.enableShadows;
  surgeGroup.add(vesselCylinder);

  const vesselTopDome = new THREE.Mesh(
    new THREE.SphereGeometry(
      1.32,
      budget.radialSegmentsHigh,
      16,
      0,
      Math.PI * 2,
      0,
      Math.PI / 2
    ),
    mats.surgeVesselWhite
  );
  vesselTopDome.position.set(-5.5, 5.09, -2.25);
  surgeGroup.add(vesselTopDome);

  // Internal Dynamic Water Column & Compressed Air Cushion (visible in Cutaway/X-Ray!)
  const surgeWaterMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(1.18, 1.18, 1.65, 20),
    mats.treatedWaterCore
  );
  surgeWaterMesh.position.set(-5.5, 3.2, -2.25);
  surgeGroup.add(surgeWaterMesh);

  const surgeAirMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(1.16, 1.16, 1.25, 20),
    mats.compressedAirCushion
  );
  surgeAirMesh.position.set(-5.5, 4.55, -2.25);
  surgeGroup.add(surgeAirMesh);

  // Blue Flanged Branch Pipe connecting Surge Vessel bottom into DN 1800 Trunk
  const surgeBranch = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.36, 2.15, 20),
    mats.pipeBlueSteel
  );
  surgeBranch.rotation.x = Math.PI / 2;
  surgeBranch.position.set(-5.5, 1.65, -1.1);
  surgeGroup.add(surgeBranch);

  // Yellow Caged Ladder & Top Guardrail Crown (matching images/spam_umbulan_facility.jpg!)
  const ladderRailL = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.025, 4.4, 8),
    mats.safetyYellow
  );
  ladderRailL.position.set(-4.12, 3.3, -2.1);
  surgeGroup.add(ladderRailL);

  const ladderRailR = ladderRailL.clone();
  ladderRailR.position.set(-4.12, 3.3, -2.4);
  surgeGroup.add(ladderRailR);

  for (let r = 0; r < 6; r++) {
    const cageHoop = new THREE.Mesh(
      new THREE.TorusGeometry(0.28, 0.018, 6, 14, Math.PI * 1.4),
      mats.safetyYellow
    );
    cageHoop.rotation.x = Math.PI / 2;
    cageHoop.position.set(-3.95, 2.4 + r * 0.56, -2.25);
    surgeGroup.add(cageHoop);
  }

  const crownRail = new THREE.Mesh(
    new THREE.TorusGeometry(0.78, 0.025, 8, 22),
    mats.safetyYellow
  );
  crownRail.rotation.x = Math.PI / 2;
  crownRail.position.set(-5.5, 6.52, -2.25);
  surgeGroup.add(crownRail);

  // Adjacent Canopy Shed with Green Air Compressor Skid & Vertical Air Receiver
  const compSkid = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.78, 0.72),
    mats.schneiderGreen
  );
  compSkid.position.set(-3.55, 1.39, -3.55);
  surgeGroup.add(compSkid);

  const airReceiver = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.32, 1.25, 16),
    mats.cabinetLightGrey
  );
  airReceiver.position.set(-4.55, 1.65, -3.85);
  surgeGroup.add(airReceiver);

  const canopyRoof = new THREE.Mesh(
    new THREE.BoxGeometry(2.35, 0.08, 1.85),
    mats.ksbPumpRoyalBlue
  );
  canopyRoof.position.set(-4.05, 2.65, -3.68);
  surgeGroup.add(canopyRoof);

  tagInspectionNode(surgeGroup, 'surge-vessel');
  group.add(surgeGroup);
  pickTargets.push(surgeGroup);

  function update(dt: number, _elapsed: number, snapshot: SystemHydraulicSnapshot): void {
    const activeRatio = snapshot.mainActivePumps / 8;
    const spinSpeed = (snapshot.pumpShaftRpm / 1480) * 14.0;
    const valveClosedRad = ((100 - snapshot.mainValveOpenPct) / 100) * (Math.PI * 0.44);

    // Spin active pump impellers & couplings, update check-valve levers & butterfly discs
    pumpRigs.forEach((rig, idx) => {
      const bayRunning = snapshot.mainActivePumps >= idx * 2 + 1;
      if (bayRunning) {
        rig.impellerMesh.rotation.z += dt * spinSpeed;
        rig.couplingMesh.rotation.z += dt * spinSpeed;
      }
      const ledMat = rig.statusLed.material as THREE.MeshStandardMaterial;
      ledMat.color.setHex(bayRunning ? 0x10b981 : 0x64748b);
      ledMat.emissiveIntensity = bayRunning ? 0.65 : 0.05;

      const chk = bayChecks[idx];
      if (chk) {
        chk.leverPivot.rotation.z = bayRunning ? 0.42 * activeRatio : -0.15;
      }
      const bfv = bayValves[idx];
      if (bfv) {
        bfv.discMesh.rotation.y = valveClosedRad;
        bfv.indicatorMesh.rotation.y = valveClosedRad;
      }
    });

    // Update 9 MCC 1.000 A cubicle LEDs (duty=green, standby=amber, off=slate)
    cubicleLeds.forEach((led, idx) => {
      const mat = led.material as THREE.MeshStandardMaterial;
      if (idx < snapshot.mainActivePumps) {
        mat.color.setHex(0x10b981);
        mat.emissive.setHex(0x059669);
        mat.emissiveIntensity = 0.6;
      } else if (idx === 8) {
        mat.color.setHex(0xf59e0b);
        mat.emissive.setHex(0xb45309);
        mat.emissiveIntensity = 0.45;
      } else {
        mat.color.setHex(0x475569);
        mat.emissiveIntensity = 0.05;
      }
    });

    // Update Surge Vessel internal water-air interface dynamically
    const waterFill = snapshot.surgeWaterFillPct / 100; // 0.28..0.82
    const totalInnerH = 2.65;
    const waterH = Math.max(0.35, totalInnerH * waterFill);
    const airH = Math.max(0.35, totalInnerH - waterH);

    surgeWaterMesh.scale.y = waterH / 1.65;
    surgeWaterMesh.position.y = 2.38 + waterH / 2;

    surgeAirMesh.scale.y = airH / 1.25;
    surgeAirMesh.position.y = 2.38 + waterH + airH / 2;
  }

  return { group, pickTargets, update };
}
