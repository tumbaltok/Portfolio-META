import * as THREE from 'three';
import type { QualityBudget } from '../core/qualityProfile';
import type { IndustrialMaterialLibrary } from './materials';

/**
 * Batches hundreds of 3D hexagonal flange & tank bolts into a single GPU InstancedMesh
 * to keep draw calls minimal while preserving close-up mechanical fastener realism.
 */
export class BoltInstanceCollector {
  private readonly matrices: THREE.Matrix4[] = [];
  private readonly dummy = new THREE.Object3D();

  addBolt(position: THREE.Vector3, quaternion?: THREE.Quaternion, scale = 1): void {
    this.dummy.position.copy(position);
    if (quaternion) {
      this.dummy.quaternion.copy(quaternion);
    } else {
      this.dummy.quaternion.identity();
    }
    this.dummy.scale.setScalar(scale);
    this.dummy.updateMatrix();
    this.matrices.push(this.dummy.matrix.clone());
  }

  addBoltRingX(
    worldCenter: THREE.Vector3,
    boltCircleRadius: number,
    boltCount: number,
    boltScale = 1
  ): void {
    const rotZ = new THREE.Quaternion().setFromAxisAngle(
      new THREE.Vector3(0, 0, 1),
      Math.PI / 2
    );
    for (let i = 0; i < boltCount; i++) {
      const angle = (i / boltCount) * Math.PI * 2;
      const pos = new THREE.Vector3(
        worldCenter.x,
        worldCenter.y + Math.cos(angle) * boltCircleRadius,
        worldCenter.z + Math.sin(angle) * boltCircleRadius
      );
      this.addBolt(pos, rotZ, boltScale);
    }
  }

  addBoltRingY(
    worldCenter: THREE.Vector3,
    boltCircleRadius: number,
    boltCount: number,
    boltScale = 1
  ): void {
    for (let i = 0; i < boltCount; i++) {
      const angle = (i / boltCount) * Math.PI * 2;
      const pos = new THREE.Vector3(
        worldCenter.x + Math.cos(angle) * boltCircleRadius,
        worldCenter.y,
        worldCenter.z + Math.sin(angle) * boltCircleRadius
      );
      this.addBolt(pos, undefined, boltScale);
    }
  }

  addBoltRingZ(
    worldCenter: THREE.Vector3,
    boltCircleRadius: number,
    boltCount: number,
    boltScale = 1
  ): void {
    const rotX = new THREE.Quaternion().setFromAxisAngle(
      new THREE.Vector3(1, 0, 0),
      Math.PI / 2
    );
    for (let i = 0; i < boltCount; i++) {
      const angle = (i / boltCount) * Math.PI * 2;
      const pos = new THREE.Vector3(
        worldCenter.x + Math.cos(angle) * boltCircleRadius,
        worldCenter.y + Math.sin(angle) * boltCircleRadius,
        worldCenter.z
      );
      this.addBolt(pos, rotX, boltScale);
    }
  }

  buildInstancedMesh(material: THREE.Material): THREE.InstancedMesh {
    const count = Math.max(1, this.matrices.length);
    const hexGeo = new THREE.CylinderGeometry(0.026, 0.026, 0.09, 6);
    const mesh = new THREE.InstancedMesh(hexGeo, material, count);
    mesh.name = 'InstancedMechanicalBolts';

    if (this.matrices.length === 0) {
      const zero = new THREE.Matrix4().makeScale(0, 0, 0);
      mesh.setMatrixAt(0, zero);
    } else {
      for (let i = 0; i < this.matrices.length; i++) {
        mesh.setMatrixAt(i, this.matrices[i]!);
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    return mesh;
  }

  get count(): number {
    return this.matrices.length;
  }
}

/**
 * Recursively assigns `userData.nodeId` to all descendants so raycasting picks the assembly.
 */
export function tagInspectionNode<T extends THREE.Object3D>(object: T, nodeId: string): T {
  object.userData.nodeId = nodeId;
  object.traverse((child) => {
    child.userData.nodeId = nodeId;
  });
  return object;
}

export interface FlangedPipeOptions {
  length: number;
  radius: number;
  mats: IndustrialMaterialLibrary;
  budget: QualityBudget;
  cutaway?: boolean;
  flangeStart?: boolean;
  flangeEnd?: boolean;
  waterCore?: boolean;
  bolts?: BoltInstanceCollector;
  worldOrigin?: THREE.Vector3;
}

/**
 * Builds a horizontal X-aligned industrial pipe spool with welded-neck flanges,
 * EPDM gaskets, internal water core, and optional instanced hex bolts.
 */
export function buildFlangedPipeX(opts: FlangedPipeOptions): THREE.Group {
  const group = new THREE.Group();
  const segs = opts.budget.radialSegmentsHigh;
  const shellMat = opts.cutaway ? opts.mats.pipeCutawayShell : opts.mats.pipeBlueSteel;

  const pipeGeo = new THREE.CylinderGeometry(opts.radius, opts.radius, opts.length, segs);
  pipeGeo.rotateZ(Math.PI / 2);
  const pipeMesh = new THREE.Mesh(pipeGeo, shellMat);
  pipeMesh.castShadow = opts.budget.enableShadows;
  pipeMesh.receiveShadow = true;
  group.add(pipeMesh);

  if (opts.waterCore !== false) {
    const coreGeo = new THREE.CylinderGeometry(
      opts.radius * 0.84,
      opts.radius * 0.84,
      opts.length * 0.99,
      Math.max(10, segs - 6)
    );
    coreGeo.rotateZ(Math.PI / 2);
    const coreMesh = new THREE.Mesh(coreGeo, opts.mats.treatedWaterCore);
    group.add(coreMesh);
  }

  const flangeR = opts.radius * 1.28;
  const flangeThick = Math.max(0.055, opts.radius * 0.14);
  const boltCount = opts.radius >= 0.42 ? 16 : opts.radius >= 0.25 ? 12 : 8;

  const addFlangeAt = (localX: number) => {
    const fGeo = new THREE.CylinderGeometry(flangeR, flangeR, flangeThick, segs);
    fGeo.rotateZ(Math.PI / 2);
    const fMesh = new THREE.Mesh(fGeo, opts.mats.flangeForgedSteel);
    fMesh.position.x = localX;
    fMesh.castShadow = opts.budget.enableShadows;
    group.add(fMesh);

    const gGeo = new THREE.CylinderGeometry(flangeR * 0.97, flangeR * 0.97, 0.018, segs);
    gGeo.rotateZ(Math.PI / 2);
    const gMesh = new THREE.Mesh(gGeo, opts.mats.gasketEpdmDark);
    gMesh.position.x = localX + (localX < 0 ? -flangeThick * 0.55 : flangeThick * 0.55);
    group.add(gMesh);

    if (opts.bolts && opts.worldOrigin) {
      opts.bolts.addBoltRingX(
        new THREE.Vector3(
          opts.worldOrigin.x + localX,
          opts.worldOrigin.y,
          opts.worldOrigin.z
        ),
        opts.radius * 1.15,
        boltCount,
        Math.max(0.75, opts.radius * 1.8)
      );
    }
  };

  if (opts.flangeStart !== false) addFlangeAt(-opts.length / 2 + flangeThick * 0.5);
  if (opts.flangeEnd !== false) addFlangeAt(opts.length / 2 - flangeThick * 0.5);

  return group;
}

/**
 * Builds a double-flanged telescopic Dismantling Joint with circumferential tie-rods.
 */
export function buildDismantlingJointX(
  radius: number,
  length: number,
  mats: IndustrialMaterialLibrary,
  budget: QualityBudget,
  bolts?: BoltInstanceCollector,
  worldOrigin?: THREE.Vector3
): THREE.Group {
  const group = new THREE.Group();
  const segs = budget.radialSegmentsHigh;
  const flangeR = radius * 1.32;

  // Inner & outer telescopic barrels
  const innerGeo = new THREE.CylinderGeometry(radius * 0.98, radius * 0.98, length, segs);
  innerGeo.rotateZ(Math.PI / 2);
  group.add(new THREE.Mesh(innerGeo, mats.stainlessSteel));

  const sleeveGeo = new THREE.CylinderGeometry(radius * 1.09, radius * 1.09, length * 0.56, segs);
  sleeveGeo.rotateZ(Math.PI / 2);
  const sleeve = new THREE.Mesh(sleeveGeo, mats.actuatorDarkGrey);
  sleeve.position.x = 0.03;
  group.add(sleeve);

  // Center gland compression ring
  const glandGeo = new THREE.CylinderGeometry(radius * 1.2, radius * 1.2, 0.06, segs);
  glandGeo.rotateZ(Math.PI / 2);
  group.add(new THREE.Mesh(glandGeo, mats.flangeForgedSteel));

  // End flanges
  for (const dir of [-1, 1]) {
    const fGeo = new THREE.CylinderGeometry(flangeR, flangeR, 0.065, segs);
    fGeo.rotateZ(Math.PI / 2);
    const fMesh = new THREE.Mesh(fGeo, mats.flangeForgedSteel);
    fMesh.position.x = dir * (length / 2 - 0.032);
    group.add(fMesh);

    if (bolts && worldOrigin) {
      bolts.addBoltRingX(
        new THREE.Vector3(
          worldOrigin.x + dir * (length / 2 - 0.032),
          worldOrigin.y,
          worldOrigin.z
        ),
        radius * 1.18,
        12,
        Math.max(0.8, radius * 1.7)
      );
    }
  }

  // 6 Tie-Rods bridging both flanges
  const rodGeo = new THREE.CylinderGeometry(0.018, 0.018, length * 1.08, 8);
  rodGeo.rotateZ(Math.PI / 2);
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    const rod = new THREE.Mesh(rodGeo, mats.boltChromateSteel);
    rod.position.set(0, Math.cos(ang) * radius * 1.22, Math.sin(ang) * radius * 1.22);
    group.add(rod);
  }

  return group;
}

/**
 * Builds a flanged tapered reducer along X (concentric or flat-top eccentric).
 */
export function buildFlangedReducerX(
  radiusLeft: number,
  radiusRight: number,
  length: number,
  eccentricFlatTop: boolean,
  mats: IndustrialMaterialLibrary,
  budget: QualityBudget
): THREE.Group {
  const group = new THREE.Group();
  const segs = budget.radialSegmentsHigh;

  const coneGeo = new THREE.CylinderGeometry(radiusRight, radiusLeft, length, segs);
  coneGeo.rotateZ(-Math.PI / 2);
  const cone = new THREE.Mesh(coneGeo, mats.pipeBlueSteel);
  if (eccentricFlatTop) {
    cone.position.y = (radiusLeft - radiusRight) * 0.35;
  }
  group.add(cone);

  const fLeftGeo = new THREE.CylinderGeometry(radiusLeft * 1.28, radiusLeft * 1.28, 0.06, segs);
  fLeftGeo.rotateZ(Math.PI / 2);
  const fLeft = new THREE.Mesh(fLeftGeo, mats.flangeForgedSteel);
  fLeft.position.x = -length / 2;
  group.add(fLeft);

  const fRightGeo = new THREE.CylinderGeometry(radiusRight * 1.28, radiusRight * 1.28, 0.06, segs);
  fRightGeo.rotateZ(Math.PI / 2);
  const fRight = new THREE.Mesh(fRightGeo, mats.flangeForgedSteel);
  fRight.position.set(length / 2, eccentricFlatTop ? (radiusLeft - radiusRight) * 0.35 : 0, 0);
  group.add(fRight);

  return group;
}

export interface ButterflyValveRig {
  readonly group: THREE.Group;
  readonly discMesh: THREE.Mesh;
  readonly indicatorMesh: THREE.Mesh;
}

/**
 * Builds a Motorized Flanged Butterfly Valve with internal rotatable disc,
 * worm gearbox, manual handwheel, and electric multi-turn actuator tower.
 */
export function buildMotorizedButterflyValveX(
  radius: number,
  mats: IndustrialMaterialLibrary,
  budget: QualityBudget
): ButterflyValveRig {
  const group = new THREE.Group();
  const segs = budget.radialSegmentsHigh;
  const bodyLen = Math.max(0.24, radius * 0.65);

  // Wafer/Flanged body
  const bodyGeo = new THREE.CylinderGeometry(radius * 1.18, radius * 1.18, bodyLen, segs);
  bodyGeo.rotateZ(Math.PI / 2);
  group.add(new THREE.Mesh(bodyGeo, mats.ksbPumpRoyalBlue));

  for (const dir of [-1, 1]) {
    const fGeo = new THREE.CylinderGeometry(radius * 1.32, radius * 1.32, 0.048, segs);
    fGeo.rotateZ(Math.PI / 2);
    const f = new THREE.Mesh(fGeo, mats.flangeForgedSteel);
    f.position.x = dir * (bodyLen / 2);
    group.add(f);
  }

  // Internal rotating butterfly disc
  const discGeo = new THREE.CylinderGeometry(radius * 0.92, radius * 0.92, 0.04, segs);
  discGeo.rotateZ(Math.PI / 2);
  const discMesh = new THREE.Mesh(discGeo, mats.impellerBronze);
  group.add(discMesh);

  // Vertical valve stem housing
  const stemH = radius * 1.35 + 0.35;
  const stemGeo = new THREE.CylinderGeometry(0.055, 0.065, stemH, 12);
  const stem = new THREE.Mesh(stemGeo, mats.actuatorDarkGrey);
  stem.position.y = stemH / 2;
  group.add(stem);

  // Worm gearbox housing
  const gearBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.22, 0.28),
    mats.actuatorDarkGrey
  );
  gearBox.position.y = stemH;
  group.add(gearBox);

  // Position dial indicator on top of gearbox
  const indicatorMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.04, 0.05),
    mats.safetyYellow
  );
  indicatorMesh.position.y = stemH + 0.13;
  group.add(indicatorMesh);

  // Electric actuator motor cylinder + side handwheel
  const motorAct = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, 0.38, 14),
    mats.motorTealIndustrial
  );
  motorAct.position.set(0, stemH + 0.28, -0.14);
  group.add(motorAct);

  const led = new THREE.Mesh(
    new THREE.SphereGeometry(0.032, 8, 8),
    mats.schneiderGreen
  );
  led.position.set(0, stemH + 0.49, -0.14);
  group.add(led);

  const wheel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.02, 0.22, 8),
    mats.stainlessSteel
  );
  wheel.rotation.x = Math.PI / 2;
  wheel.position.set(0, stemH, 0.22);
  group.add(wheel);

  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(0.15, 0.022, 8, 18),
    mats.safetyOrange
  );
  rim.position.set(0, stemH, 0.33);
  group.add(rim);

  return { group, discMesh, indicatorMesh };
}

export interface CheckValveRig {
  readonly group: THREE.Group;
  readonly leverPivot: THREE.Group;
}

/**
 * Builds a Tilting-Disc / Swing Check Valve with bolted top inspection bonnet
 * and external hydraulic-damped counterweight lever arm.
 */
export function buildSwingCheckValveX(
  radius: number,
  mats: IndustrialMaterialLibrary,
  budget: QualityBudget
): CheckValveRig {
  const group = new THREE.Group();
  const segs = budget.radialSegmentsHigh;
  const len = Math.max(0.36, radius * 1.15);

  // Belly valve body
  const belly = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 1.24, segs, 14),
    mats.ksbPumpRoyalBlue
  );
  belly.scale.set(1.15, 1.05, 1.05);
  group.add(belly);

  // Flanged ends
  for (const dir of [-1, 1]) {
    const fGeo = new THREE.CylinderGeometry(radius * 1.3, radius * 1.3, 0.05, segs);
    fGeo.rotateZ(Math.PI / 2);
    const f = new THREE.Mesh(fGeo, mats.flangeForgedSteel);
    f.position.x = dir * (len / 2);
    group.add(f);
  }

  // Top bolted bonnet cover
  const bonnet = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.92, radius * 0.98, 0.12, segs),
    mats.flangeForgedSteel
  );
  bonnet.position.y = radius * 1.18;
  group.add(bonnet);

  // Counterweight lever pivot on front side
  const leverPivot = new THREE.Group();
  leverPivot.position.set(0, radius * 0.45, radius * 1.22);

  const arm = new THREE.Mesh(
    new THREE.BoxGeometry(0.34, 0.04, 0.03),
    mats.actuatorDarkGrey
  );
  arm.position.x = 0.15;
  leverPivot.add(arm);

  const weight = new THREE.Mesh(
    new THREE.CylinderGeometry(0.085, 0.085, 0.09, 14),
    mats.safetyYellow
  );
  weight.rotation.x = Math.PI / 2;
  weight.position.set(0.31, 0, 0.03);
  leverPivot.add(weight);

  group.add(leverPivot);
  return { group, leverPivot };
}

/**
 * Builds a Custody-Transfer Electromagnetic Flowmeter with contrasting liner body,
 * grounding rings, coil housing, and pedestal digital transmitter head.
 */
export function buildElectromagneticFlowmeterX(
  radius: number,
  mats: IndustrialMaterialLibrary,
  budget: QualityBudget
): THREE.Group {
  const group = new THREE.Group();
  const segs = budget.radialSegmentsHigh;
  const len = Math.max(0.42, radius * 1.3);

  const tubeGeo = new THREE.CylinderGeometry(radius * 1.06, radius * 1.06, len, segs);
  tubeGeo.rotateZ(Math.PI / 2);
  group.add(new THREE.Mesh(tubeGeo, mats.actuatorDarkGrey));

  // Coil saddle housing
  const coilGeo = new THREE.CylinderGeometry(radius * 1.22, radius * 1.22, len * 0.52, segs);
  coilGeo.rotateZ(Math.PI / 2);
  group.add(new THREE.Mesh(coilGeo, mats.motorTealIndustrial));

  // Stainless grounding rings + Forged flanges
  for (const dir of [-1, 1]) {
    const grGeo = new THREE.CylinderGeometry(radius * 1.26, radius * 1.26, 0.02, segs);
    grGeo.rotateZ(Math.PI / 2);
    const gr = new THREE.Mesh(grGeo, mats.stainlessSteel);
    gr.position.x = dir * (len / 2 + 0.01);
    group.add(gr);

    const flGeo = new THREE.CylinderGeometry(radius * 1.32, radius * 1.32, 0.055, segs);
    flGeo.rotateZ(Math.PI / 2);
    const fl = new THREE.Mesh(flGeo, mats.flangeForgedSteel);
    fl.position.x = dir * (len / 2 - 0.025);
    group.add(fl);
  }

  // Vertical stem & digital transmitter head
  const neckH = radius * 1.3 + 0.32;
  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.035, neckH, 10),
    mats.stainlessSteel
  );
  neck.position.y = neckH / 2;
  group.add(neck);

  const head = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13, 0.13, 0.16, 16),
    mats.cabinetLightGrey
  );
  head.rotation.x = Math.PI / 3;
  head.position.y = neckH + 0.08;
  group.add(head);

  const screen = new THREE.Mesh(
    new THREE.CircleGeometry(0.095, 16),
    mats.schneiderGreen
  );
  screen.rotation.x = -Math.PI / 6;
  screen.position.set(0, neckH + 0.13, 0.075);
  group.add(screen);

  return group;
}

export interface KsbPumpAssemblyRig {
  readonly lod: THREE.LOD;
  readonly impellerMesh: THREE.Mesh;
  readonly couplingMesh: THREE.Mesh;
  readonly statusLed: THREE.Mesh;
}

/**
 * Builds an authentic KSB RDLO / Omega horizontal axially-split volute centrifugal pump
 * coupled to a finned 450 kW electric motor on a structural skid, wrapped in a 2-level THREE.LOD.
 * Axis layout: Motor at -Z, Pump volute at +Z, Suction/Discharge nozzles along +/-X!
 */
export function buildKsbSplitCasePumpWithLod(
  scaleFactor: number,
  mats: IndustrialMaterialLibrary,
  budget: QualityBudget
): KsbPumpAssemblyRig {
  const lod = new THREE.LOD();
  const hi = new THREE.Group();
  hi.scale.setScalar(scaleFactor);

  // Structural steel baseplate skid
  const skid = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 0.14, 2.75),
    mats.ksbPumpRoyalBlue
  );
  skid.position.y = 0.07;
  skid.castShadow = budget.enableShadows;
  skid.receiveShadow = true;
  hi.add(skid);

  // Lower volute casing (opaque royal blue)
  const lowerVolute = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.48, 0.56, budget.radialSegmentsHigh, 1, false, 0, Math.PI),
    mats.ksbPumpRoyalBlue
  );
  lowerVolute.rotation.z = Math.PI / 2;
  lowerVolute.rotation.y = Math.PI / 2;
  lowerVolute.position.set(0, 0.58, 0.72);
  hi.add(lowerVolute);

  // Upper axially-split casing cover (Cutaway-capable!)
  const upperVolute = new THREE.Mesh(
    new THREE.SphereGeometry(
      0.47,
      budget.radialSegmentsHigh,
      14,
      0,
      Math.PI * 2,
      0,
      Math.PI * 0.52
    ),
    mats.pipeCutawayShell
  );
  upperVolute.scale.set(0.75, 1.05, 1.0);
  upperVolute.position.set(0, 0.58, 0.72);
  hi.add(upperVolute);

  // Horizontal split casing bolted flange skirt
  const splitFlange = new THREE.Mesh(
    new THREE.BoxGeometry(0.84, 0.06, 1.06),
    mats.flangeForgedSteel
  );
  splitFlange.position.set(0, 0.58, 0.72);
  hi.add(splitFlange);

  // Pump pedestal feet
  const pumpFoot = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.42, 0.62),
    mats.ksbPumpRoyalBlue
  );
  pumpFoot.position.set(0, 0.32, 0.72);
  hi.add(pumpFoot);

  // Internal double-suction bronze impeller (spins dynamically & shines in Cutaway/X-Ray!)
  const impellerMesh = new THREE.Mesh(
    new THREE.TorusKnotGeometry(0.22, 0.065, 36, 8, 2, 3),
    mats.impellerBronze
  );
  impellerMesh.position.set(0, 0.58, 0.72);
  hi.add(impellerMesh);

  // DE & NDE bearing housings along Z shaft
  for (const bz of [0.22, 1.22]) {
    const brg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.14, 0.24, 14),
      mats.ksbPumpRoyalBlue
    );
    brg.rotation.x = Math.PI / 2;
    brg.position.set(0, 0.58, bz);
    hi.add(brg);
  }

  // Stainless steel shaft & spacer coupling
  const couplingGeo = new THREE.CylinderGeometry(0.085, 0.085, 0.44, 12);
  couplingGeo.rotateX(Math.PI / 2);
  const couplingMesh = new THREE.Mesh(couplingGeo, mats.stainlessSteel);
  couplingMesh.position.set(0, 0.58, -0.05);
  hi.add(couplingMesh);

  // Yellow coupling safety guard arch
  const guard = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 0.3, 12, 1, false, 0, Math.PI),
    mats.safetyYellow
  );
  guard.rotation.z = Math.PI / 2;
  guard.rotation.y = Math.PI / 2;
  guard.position.set(0, 0.58, -0.05);
  hi.add(guard);

  // Finned Teal 450 kW Induction Motor at -Z
  const motorBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.41, 0.41, 1.08, budget.radialSegmentsHigh),
    mats.motorTealIndustrial
  );
  motorBody.rotation.x = Math.PI / 2;
  motorBody.position.set(0, 0.58, -0.78);
  motorBody.castShadow = budget.enableShadows;
  hi.add(motorBody);

  // Cooling fins along motor frame
  for (let f = 0; f < 8; f++) {
    const ang = (f / 8) * Math.PI * 2;
    const fin = new THREE.Mesh(
      new THREE.BoxGeometry(0.03, 0.08, 0.92),
      mats.motorTealIndustrial
    );
    fin.position.set(
      Math.cos(ang) * 0.41,
      0.58 + Math.sin(ang) * 0.41,
      -0.78
    );
    fin.rotation.z = -ang;
    hi.add(fin);
  }

  // Motor rear fan cowl + top HV/LV terminal box + status LED
  const cowl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.41, 0.18, 16),
    mats.actuatorDarkGrey
  );
  cowl.rotation.x = Math.PI / 2;
  cowl.position.set(0, 0.58, -1.36);
  hi.add(cowl);

  const termBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.24, 0.32),
    mats.cabinetLightGrey
  );
  termBox.position.set(0.22, 1.02, -0.68);
  hi.add(termBox);

  const statusLed = new THREE.Mesh(
    new THREE.SphereGeometry(0.045, 8, 8),
    mats.schneiderGreen.clone()
  );
  statusLed.position.set(0.22, 1.17, -0.68);
  hi.add(statusLed);

  // Side suction (+X) & discharge (-X) nozzles on pump volute
  for (const dir of [-1, 1]) {
    const nozGeo = new THREE.CylinderGeometry(0.22, 0.24, 0.44, 16);
    nozGeo.rotateZ(Math.PI / 2);
    const noz = new THREE.Mesh(nozGeo, mats.ksbPumpRoyalBlue);
    noz.position.set(dir * 0.46, 0.52, 0.72);
    hi.add(noz);
  }

  // LOD Level 1 (Far distance simplified silhouette)
  const lo = new THREE.Group();
  lo.scale.setScalar(scaleFactor);
  const loSkid = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.14, 2.75), mats.ksbPumpRoyalBlue);
  loSkid.position.y = 0.07;
  lo.add(loSkid);
  const loPump = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.85, 0.9), mats.ksbPumpRoyalBlue);
  loPump.position.set(0, 0.56, 0.72);
  lo.add(loPump);
  const loMotor = new THREE.Mesh(
    new THREE.CylinderGeometry(0.4, 0.4, 1.15, 10),
    mats.motorTealIndustrial
  );
  loMotor.rotation.x = Math.PI / 2;
  loMotor.position.set(0, 0.58, -0.8);
  lo.add(loMotor);

  lod.addLevel(hi, 0);
  lod.addLevel(lo, budget.lodNearDistance);

  return { lod, impellerMesh, couplingMesh, statusLed };
}

/**
 * Builds industrial tubular safety guardrail along a straight segment between two XZ points.
 */
export function buildSafetyHandrailSegment(
  start: THREE.Vector3,
  end: THREE.Vector3,
  height: number,
  mat: THREE.Material
): THREE.Group {
  const group = new THREE.Group();
  const delta = new THREE.Vector3().subVectors(end, start);
  const len = delta.length();
  if (len < 0.05) return group;

  const mid = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
  const angleY = Math.atan2(delta.x, delta.z);

  const railHolder = new THREE.Group();
  railHolder.position.copy(mid);
  railHolder.rotation.y = angleY;

  for (const ry of [height, height * 0.54]) {
    const railGeo = new THREE.CylinderGeometry(0.022, 0.022, len, 8);
    railGeo.rotateX(Math.PI / 2);
    const rail = new THREE.Mesh(railGeo, mat);
    rail.position.y = ry;
    railHolder.add(rail);
  }

  const postCount = Math.max(2, Math.round(len / 1.6) + 1);
  for (let i = 0; i < postCount; i++) {
    const zOffset = -len / 2 + (i / (postCount - 1)) * len;
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.026, 0.026, height, 8),
      mat
    );
    post.position.set(0, height / 2, zOffset);
    railHolder.add(post);
  }

  group.add(railHolder);
  return group;
}
