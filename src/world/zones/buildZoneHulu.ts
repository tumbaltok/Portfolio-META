import * as THREE from 'three';
import type { QualityBudget } from '../../core/qualityProfile';
import type { SystemHydraulicSnapshot } from '../../simulation/hydraulicEngine';
import type { IndustrialMaterialLibrary } from '../materials';
import {
  BoltInstanceCollector,
  buildFlangedPipeX,
  buildSafetyHandrailSegment,
  tagInspectionNode,
} from '../mechanicalPrimitives';

export interface ZoneHuluController {
  readonly group: THREE.Group;
  readonly pickTargets: THREE.Object3D[];
  update: (elapsed: number, snapshot: SystemHydraulicSnapshot) => void;
}

/**
 * Builds Zone 1 — HULU (KM 0.00, +33 mdpl):
 * HL-01 Broncapturing Spring Pond, HL-02 SS304 Trash Rack,
 * HL-03 Motorized Rising-Stem Penstock Sluice Gate, HL-04 Wet Well & Bellmouth Suction.
 */
export function buildZoneHulu(
  mats: IndustrialMaterialLibrary,
  budget: QualityBudget,
  bolts: BoltInstanceCollector
): ZoneHuluController {
  const group = new THREE.Group();
  group.name = 'Zone01_HuluIntake';
  const pickTargets: THREE.Object3D[] = [];

  // Elevated foothill concrete terrace (+2.0m base representing +33 mdpl Winongan spring)
  const terrace = new THREE.Mesh(
    new THREE.BoxGeometry(22.0, 2.0, 12.5),
    mats.concreteStructural
  );
  terrace.position.set(-33.5, 1.0, 0.0);
  terrace.receiveShadow = true;
  group.add(terrace);

  // Volcanic Bromo-Tengger rock backdrop behind spring
  const rockPositions: Array<[number, number, number, number]> = [
    [-43.0, 3.6, -3.5, 2.6],
    [-43.5, 4.4, 0.5, 3.1],
    [-42.6, 3.2, 3.8, 2.3],
    [-40.2, 3.0, -4.6, 1.9],
  ];
  for (const [rx, ry, rz, rs] of rockPositions) {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(rs, 1), mats.volcanicRock);
    rock.position.set(rx, ry, rz);
    rock.scale.set(1.1, 0.85, 1.2);
    group.add(rock);
  }

  // =========================================================================
  // HL-01: Kolam Penurapan Mata Air Umbulan (Broncapturing Pond) @ X = -38.0
  // =========================================================================
  const pondGroup = new THREE.Group();
  // Perimeter basin walls
  const wallNorth = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 1.35, 0.42),
    mats.concreteStructural
  );
  wallNorth.position.set(-38.0, 2.67, -3.1);
  pondGroup.add(wallNorth);

  const wallWest = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 1.35, 6.6),
    mats.concreteStructural
  );
  wallWest.position.set(-41.4, 2.67, 0.0);
  pondGroup.add(wallWest);

  // South wall with Sharp-Crested Ecological Overflow Weir cutout
  const wallSouthLeft = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 1.35, 0.42),
    mats.concreteStructural
  );
  wallSouthLeft.position.set(-40.2, 2.67, 3.1);
  pondGroup.add(wallSouthLeft);

  const wallSouthRight = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 1.35, 0.42),
    mats.concreteStructural
  );
  wallSouthRight.position.set(-35.8, 2.67, 3.1);
  pondGroup.add(wallSouthRight);

  const weirCrest = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 0.82, 0.36),
    mats.stainlessSteel
  );
  weirCrest.position.set(-38.0, 2.41, 3.1);
  pondGroup.add(weirCrest);

  // Overflow waterfall sheet spilling excess spring yield (>4,000 L/s)
  const overflowSheet = new THREE.Mesh(
    new THREE.BoxGeometry(2.0, 0.95, 0.55),
    mats.rawSpringWater
  );
  overflowSheet.position.set(-38.0, 2.38, 3.48);
  overflowSheet.rotation.x = 0.32;
  pondGroup.add(overflowSheet);

  // Crystal-clear spring water pool surface
  const springSurface = new THREE.Mesh(
    new THREE.BoxGeometry(6.6, 0.9, 5.8),
    mats.rawSpringWater
  );
  springSurface.position.set(-38.0, 2.52, 0.0);
  pondGroup.add(springSurface);

  // Concentric artesian upwelling rings inside basin
  const upwellingRings: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.35 + i * 0.45, 0.44 + i * 0.45, 24),
      mats.compressedAirCushion
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(-38.6, 2.99, -0.2);
    pondGroup.add(ring);
    upwellingRings.push(ring);
  }

  // Yellow tubular perimeter safety handrails (as in images/umbulan.jpg)
  pondGroup.add(
    buildSafetyHandrailSegment(
      new THREE.Vector3(-41.3, 3.35, -3.1),
      new THREE.Vector3(-34.6, 3.35, -3.1),
      0.95,
      mats.safetyYellow
    ),
    buildSafetyHandrailSegment(
      new THREE.Vector3(-41.3, 3.35, -3.1),
      new THREE.Vector3(-41.3, 3.35, 3.1),
      0.95,
      mats.safetyYellow
    ),
    buildSafetyHandrailSegment(
      new THREE.Vector3(-34.6, 3.35, -3.1),
      new THREE.Vector3(-34.6, 3.35, -1.2),
      0.95,
      mats.safetyYellow
    ),
    buildSafetyHandrailSegment(
      new THREE.Vector3(-34.6, 3.35, 1.2),
      new THREE.Vector3(-34.6, 3.35, 3.1),
      0.95,
      mats.safetyYellow
    )
  );

  tagInspectionNode(pondGroup, 'spring-basin');
  group.add(pondGroup);
  pickTargets.push(pondGroup);

  // Connecting concrete approach channel walls (-34.6 to -27.5)
  for (const side of [-1, 1]) {
    const chanWall = new THREE.Mesh(
      new THREE.BoxGeometry(7.4, 1.35, 0.34),
      mats.concreteStructural
    );
    chanWall.position.set(-31.0, 2.67, side * 1.35);
    group.add(chanWall);
  }
  const channelWater = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 0.82, 2.35),
    mats.rawSpringWater
  );
  channelWater.position.set(-31.0, 2.45, 0.0);
  group.add(channelWater);

  // =========================================================================
  // HL-02: Coarse & Fine Bar Screen (Trash Rack SS304) @ X = -32.2
  // =========================================================================
  const rackGroup = new THREE.Group();
  const rackFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 1.48, 2.42),
    mats.actuatorDarkGrey
  );
  rackFrame.position.set(-32.2, 2.75, 0.0);
  rackFrame.rotation.z = -0.26; // 75 deg inclination
  rackGroup.add(rackFrame);

  // Instanced SS304 parallel flat screen bars
  const barCount = 18;
  const barGeo = new THREE.BoxGeometry(0.08, 1.42, 0.028);
  const barInst = new THREE.InstancedMesh(barGeo, mats.stainlessSteel, barCount);
  const barDummy = new THREE.Object3D();
  for (let i = 0; i < barCount; i++) {
    const zPos = -1.05 + (i / (barCount - 1)) * 2.1;
    barDummy.position.set(-32.2, 2.75, zPos);
    barDummy.rotation.set(0, 0, -0.26);
    barDummy.updateMatrix();
    barInst.setMatrixAt(i, barDummy.matrix);
  }
  barInst.instanceMatrix.needsUpdate = true;
  rackGroup.add(barInst);

  // Operator raking catwalk deck above Trash Rack
  const rakeDeck = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.12, 3.2),
    mats.concreteStructural
  );
  rakeDeck.position.set(-31.7, 3.4, 0.0);
  rackGroup.add(rakeDeck);

  // Differential ultrasonic level sensor masts (upstream & downstream of screen)
  for (const dx of [-0.65, 0.55]) {
    const mast = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 0.85, 8),
      mats.stainlessSteel
    );
    mast.position.set(-32.2 + dx, 3.75, -1.1);
    rackGroup.add(mast);
    const sensor = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 0.14, 12),
      mats.motorTealIndustrial
    );
    sensor.position.set(-32.2 + dx, 3.35, -1.1);
    rackGroup.add(sensor);
  }

  tagInspectionNode(rackGroup, 'trash-rack');
  group.add(rackGroup);
  pickTargets.push(rackGroup);

  // =========================================================================
  // HL-03: Motorized Rising-Stem Penstock / Sluice Gate @ X = -29.2
  // =========================================================================
  const gateGroup = new THREE.Group();
  // Vertical cast-iron guide columns + top actuator yoke bridge
  for (const side of [-1, 1]) {
    const guide = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 2.55, 0.22),
      mats.actuatorDarkGrey
    );
    guide.position.set(-29.2, 3.3, side * 1.18);
    gateGroup.add(guide);
  }
  const topYoke = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.24, 2.65),
    mats.ksbPumpRoyalBlue
  );
  topYoke.position.set(-29.2, 4.55, 0.0);
  gateGroup.add(topYoke);

  // Movable SS304 Gate Leaf + Trapezoidal Rising Stem
  const gateLeafMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.1, 1.15, 2.22),
    mats.stainlessSteel
  );
  gateLeafMesh.position.set(-29.2, 2.95, 0.0);
  gateGroup.add(gateLeafMesh);

  const risingStemMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.042, 0.042, 2.1, 12),
    mats.stainlessSteel
  );
  risingStemMesh.position.set(-29.2, 4.15, 0.0);
  gateGroup.add(risingStemMesh);

  // Multi-turn electric actuator + bevel gearbox + handwheel
  const gearbox = new THREE.Mesh(
    new THREE.BoxGeometry(0.38, 0.32, 0.38),
    mats.actuatorDarkGrey
  );
  gearbox.position.set(-29.2, 4.82, 0.0);
  gateGroup.add(gearbox);

  const gateMotor = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 0.48, 14),
    mats.motorTealIndustrial
  );
  gateMotor.rotation.z = Math.PI / 2;
  gateMotor.position.set(-28.85, 4.84, 0.0);
  gateGroup.add(gateMotor);

  const gateWheel = new THREE.Mesh(
    new THREE.TorusGeometry(0.2, 0.026, 8, 20),
    mats.safetyOrange
  );
  gateWheel.position.set(-29.2, 4.84, 0.32);
  gateGroup.add(gateWheel);

  tagInspectionNode(gateGroup, 'sluice-gate');
  group.add(gateGroup);
  pickTargets.push(gateGroup);

  // =========================================================================
  // HL-04: Intake Wet Well, Anti-Vortex Baffle & Bellmouth Suction @ X = -25.6
  // =========================================================================
  const wetWellGroup = new THREE.Group();

  // Back & bottom concrete chamber (opaque) + front cutaway shell (transparent in Cutaway/X-Ray!)
  const wwBack = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 2.4, 0.32),
    mats.concreteStructural
  );
  wwBack.position.set(-25.6, 2.2, -1.75);
  wetWellGroup.add(wwBack);

  const wwCutawayFront = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 2.4, 3.2),
    mats.concreteCutawayShell
  );
  wwCutawayFront.position.set(-25.6, 2.2, 0.0);
  wetWellGroup.add(wwCutawayFront);

  // Dynamic Wet-Well water volume inside chamber
  const wetWellWater = new THREE.Mesh(
    new THREE.BoxGeometry(3.35, 1.65, 2.85),
    mats.rawSpringWater
  );
  wetWellWater.position.set(-25.6, 2.0, 0.0);
  wetWellGroup.add(wetWellWater);

  // Cruciform 4-fin SS304 Anti-Vortex Baffle Plate on wet-well floor
  for (const rotY of [0, Math.PI / 2]) {
    const fin = new THREE.Mesh(
      new THREE.BoxGeometry(1.35, 0.55, 0.05),
      mats.stainlessSteel
    );
    fin.position.set(-25.6, 1.42, 0.0);
    fin.rotation.y = rotY;
    wetWellGroup.add(fin);
  }

  // Submerged Flared Trumpet Bellmouth Suction Inlet + 90-deg riser elbow to Zone 2
  const bellmouth = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.82, 0.55, budget.radialSegmentsHigh),
    mats.pipeBlueSteel
  );
  bellmouth.position.set(-25.6, 1.72, 0.0);
  wetWellGroup.add(bellmouth);

  const elbowTorus = new THREE.Mesh(
    new THREE.TorusGeometry(0.45, 0.44, 14, 20, Math.PI / 2),
    mats.pipeBlueSteel
  );
  elbowTorus.rotation.z = Math.PI / 2;
  elbowTorus.position.set(-25.15, 2.0, 0.0);
  wetWellGroup.add(elbowTorus);

  // Outlet flanged pipe exiting east wall with welded Puddle Flange collar
  const outletPipe = buildFlangedPipeX({
    length: 2.3,
    radius: 0.46,
    mats,
    budget,
    cutaway: true,
    flangeStart: false,
    flangeEnd: true,
    bolts,
    worldOrigin: new THREE.Vector3(-24.0, 2.0, 0.0),
  });
  outletPipe.position.set(-24.0, 2.0, 0.0);
  wetWellGroup.add(outletPipe);

  const puddleCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.72, 0.72, 0.14, 20),
    mats.flangeForgedSteel
  );
  puddleCollar.rotation.z = Math.PI / 2;
  puddleCollar.position.set(-23.7, 2.0, 0.0);
  wetWellGroup.add(puddleCollar);

  tagInspectionNode(wetWellGroup, 'wet-well');
  group.add(wetWellGroup);
  pickTargets.push(wetWellGroup);

  function update(elapsed: number, snapshot: SystemHydraulicSnapshot): void {
    // Animate artesian upwelling concentric ripples
    upwellingRings.forEach((ring, idx) => {
      const phase = ((elapsed * 0.55 + idx * 0.33) % 1);
      const scale = 0.65 + phase * 1.15;
      ring.scale.setScalar(scale);
    });

    // Overflow weir thickness scales with excess spring flow
    const overflowNorm = Math.min(1.4, snapshot.overflowWeirLps / 1200);
    overflowSheet.visible = snapshot.overflowWeirLps > 30;
    overflowSheet.scale.y = Math.max(0.25, overflowNorm);

    // Motorized Sluice Gate leaf height tracks sluiceGateOpenPct (12..100%)
    const gateLift = (snapshot.sluiceGateOpenPct / 100) * 0.78;
    gateLeafMesh.position.y = 2.52 + gateLift;
    risingStemMesh.position.y = 3.85 + gateLift;

    // Wet-well water level tracks snapshot.wetWellLevelM
    const levelRatio = Math.max(0.55, Math.min(1.1, snapshot.wetWellLevelM / 4.1));
    wetWellWater.scale.y = levelRatio;
  }

  return { group, pickTargets, update };
}
