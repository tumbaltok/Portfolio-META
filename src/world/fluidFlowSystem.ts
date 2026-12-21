import * as THREE from 'three';
import type { QualityBudget } from '../core/qualityProfile';
import type { SystemHydraulicSnapshot } from '../simulation/hydraulicEngine';

interface FlowPathSegment {
  readonly curve: THREE.CatmullRomCurve3;
  readonly colorStart: THREE.Color;
  readonly colorEnd: THREE.Color;
  readonly weight: number;
}

export interface FluidFlowSystemController {
  readonly group: THREE.Group;
  setVisible: (visible: boolean) => void;
  update: (dt: number, elapsed: number, snapshot: SystemHydraulicSnapshot) => void;
  dispose: () => void;
}

/**
 * Instanced 3D Fluid Streamline System visualizing water movement continuously
 * from Mata Air Umbulan (X=-39) -> Intake -> Static Mixer -> KSB Main Pumps ->
 * Surge Tee -> 97 km Transmission & TBM Tunnel -> Booster Station ->
 * Rumah Meter Flowmeter -> GFS Reservoir -> 6 Regional PDAM Distribution Branches (X=+42).
 */
export function createFluidFlowSystem(budget: QualityBudget): FluidFlowSystemController {
  const group = new THREE.Group();
  group.name = 'EndToEndFluidStreamlines';

  // Main trunk corridor spline from Hulu spring to Hilir manifold
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-39.5, 2.75, 0.0), // Spring artesian upwelling
    new THREE.Vector3(-34.0, 2.75, 0.0), // Pre-trash-rack channel
    new THREE.Vector3(-32.2, 2.72, 0.0), // Through SS304 Trash Rack
    new THREE.Vector3(-29.2, 2.65, 0.0), // Under Motorized Sluice Gate
    new THREE.Vector3(-25.6, 2.15, 0.0), // Into Wet Well Bellmouth
    new THREE.Vector3(-21.6, 2.0, 0.0), // Chlorination injection point
    new THREE.Vector3(-19.2, 2.0, 0.0), // Through Helical Static Mixer
    new THREE.Vector3(-15.8, 1.85, 1.55), // Suction Header Manifold
    new THREE.Vector3(-12.5, 1.85, 0.2), // Through KSB RDLO Split-Case Pumps
    new THREE.Vector3(-9.2, 1.9, -1.35), // Discharge Collector Header DN 1800
    new THREE.Vector3(-5.5, 1.9, -0.2), // Past Hydropneumatic Surge Tee
    new THREE.Vector3(1.2, 1.45, 0.0), // 97 KM Coated Carbon Steel Trunk
    new THREE.Vector3(7.2, 1.55, 0.0), // Crest Air Valve & Trough Washout zone
    new THREE.Vector3(13.2, 0.92, 0.0), // Sub-surface TBM Microtunneling Underpass
    new THREE.Vector3(19.4, 1.55, 0.0), // Downstream Booster Pump Station
    new THREE.Vector3(27.2, 1.25, 0.0), // Rumah Meter Electromagnetic Flowmeter & PRV
    new THREE.Vector3(33.2, 1.2, -0.5), // GFS Balancing Reservoir Tie-In
    new THREE.Vector3(39.0, 1.15, 0.0), // Regional Distribution Header Manifold
  ]);

  const segments: FlowPathSegment[] = [
    {
      curve: trunkCurve,
      colorStart: new THREE.Color(0x0d9488), // Raw volcanic spring teal
      colorEnd: new THREE.Color(0x0369a1), // Pressurized chlorinated drinking water
      weight: 0.82,
    },
  ];

  // 6 Regional Distribution Branch curves at X = +39.0 .. +42.4
  const branchZOffsets = [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5];
  const branchColors = [0x0369a1, 0x1d4ed8, 0x3730a3, 0x0f766e, 0xb45309, 0x0e7490];
  branchZOffsets.forEach((bz, idx) => {
    segments.push({
      curve: new THREE.CatmullRomCurve3([
        new THREE.Vector3(39.0, 1.15, bz * 0.35),
        new THREE.Vector3(40.4, 1.15, bz),
        new THREE.Vector3(42.6, 1.15, bz),
      ]),
      colorStart: new THREE.Color(0x0369a1),
      colorEnd: new THREE.Color(branchColors[idx] ?? 0x38bdf8),
      weight: 0.03,
    });
  });

  const totalParticles = budget.flowParticleCount;
  const particleGeo = new THREE.CapsuleGeometry(0.068, 0.24, 4, 8);
  particleGeo.rotateZ(Math.PI / 2);

  const particleMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.9,
  });

  const instanced = new THREE.InstancedMesh(particleGeo, particleMat, totalParticles);
  instanced.frustumCulled = false;
  group.add(instanced);

  // Assign each particle to a segment & phase offset
  const assignments: Array<{ segIndex: number; phase: number; radialJitter: number }> = [];
  let cursor = 0;
  segments.forEach((seg, segIndex) => {
    const count =
      segIndex === segments.length - 1
        ? Math.max(1, totalParticles - cursor)
        : Math.max(2, Math.round(totalParticles * seg.weight));
    for (let i = 0; i < count && cursor < totalParticles; i++) {
      assignments.push({
        segIndex,
        phase: i / count,
        radialJitter: ((cursor % 5) - 2) * 0.035,
      });
      cursor++;
    }
  });

  const dummy = new THREE.Object3D();
  const pos = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const lookMatrix = new THREE.Matrix4();
  const tempColor = new THREE.Color();
  let flowPhase = 0;

  function update(dt: number, elapsed: number, snapshot: SystemHydraulicSnapshot): void {
    const flowRatio = snapshot.capturedIntakeLps / 4000;
    const speed = flowRatio <= 0.01 ? 0.004 : 0.045 + flowRatio * 0.115;
    flowPhase = (flowPhase + dt * speed) % 1;

    const pulse = 0.88 + 0.14 * Math.sin(elapsed * 4.0);

    for (let i = 0; i < assignments.length; i++) {
      const item = assignments[i]!;
      const seg = segments[item.segIndex]!;
      const t = (item.phase + flowPhase * (item.segIndex === 0 ? 1 : 2.8)) % 1;

      seg.curve.getPointAt(t, pos);
      seg.curve.getTangentAt(t, tangent);

      pos.y += item.radialJitter;
      pos.z += item.radialJitter * 0.7;

      dummy.position.copy(pos);
      lookMatrix.lookAt(pos, pos.clone().add(tangent), up);
      dummy.quaternion.setFromRotationMatrix(lookMatrix);
      // Capsule rotated along X; align X forward along -Z lookAt
      dummy.rotateY(Math.PI / 2);

      const scaleScale = flowRatio <= 0.01 ? 0.35 : (0.7 + 0.45 * flowRatio) * pulse;
      dummy.scale.set(scaleScale * 1.25, scaleScale * 0.85, scaleScale * 0.85);
      dummy.updateMatrix();
      instanced.setMatrixAt(i, dummy.matrix);

      tempColor.copy(seg.colorStart).lerp(seg.colorEnd, t);
      instanced.setColorAt(i, tempColor);
    }

    instanced.instanceMatrix.needsUpdate = true;
    if (instanced.instanceColor) {
      instanced.instanceColor.needsUpdate = true;
    }
  }

  function setVisible(visible: boolean): void {
    group.visible = visible;
  }

  function dispose(): void {
    particleGeo.dispose();
    particleMat.dispose();
  }

  return { group, setVisible, update, dispose };
}
