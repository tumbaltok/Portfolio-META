import * as THREE from 'three';
import type { QualityBudget } from '../core/qualityProfile';
import type { IndustrialMaterialLibrary } from './materials';

export interface ArchitecturalEnvironmentRig {
  readonly group: THREE.Group;
  dispose: () => void;
}

/**
 * Builds a rich, white-themed Architectural Scale-Model Environment (Maquette)
 * around the 4 operational zones so the full-viewport 3D view feels dimensional,
 * grounded, and sculpted rather than floating in a blank white void:
 *  1. Procedural Daylight Studio Sky Dome (porcelain-sky zenith -> warm white horizon)
 *  2. Beveled Architectural Presentation Plinth (Base Table) with zone datum strips & scale ticks
 *  3. Stepped White Architectural Topographic Contours:
 *     - West: Bromo–Tengger Volcanic Spring Catchment ridges & conservation trees
 *     - Mid: East Java Toll-Road Corridor & Kali Porong River Channel crossing under TBM
 *     - East: Bukit Giri Gresik coastal limestone hill contours & urban service blocks
 */
export function buildArchitecturalEnvironment(
  mats: IndustrialMaterialLibrary,
  budget: QualityBudget
): ArchitecturalEnvironmentRig {
  const group = new THREE.Group();
  group.name = 'ArchitecturalMaquetteEnvironment';

  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // =========================================================================
  // 1. Procedural Daylight Studio Sky Dome (eliminates flat empty background)
  // =========================================================================
  const skyGeo = track(new THREE.SphereGeometry(155, 32, 20));
  const skyMat = track(
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uZenithColor: { value: new THREE.Color(0xd7e5f4) },
        uMidSkyColor: { value: new THREE.Color(0xedf3f9) },
        uHorizonColor: { value: new THREE.Color(0xffffff) },
        uGroundColor: { value: new THREE.Color(0xe5ecf3) },
        uSunDir: { value: new THREE.Vector3(0.45, 0.58, 0.35).normalize() },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uZenithColor;
        uniform vec3 uMidSkyColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uGroundColor;
        uniform vec3 uSunDir;
        varying vec3 vWorldPos;
        void main() {
          vec3 dir = normalize(vWorldPos);
          float h = dir.y;
          vec3 col;
          if (h >= 0.0) {
            float t1 = smoothstep(0.0, 0.22, h);
            float t2 = smoothstep(0.18, 0.78, h);
            col = mix(uHorizonColor, uMidSkyColor, t1);
            col = mix(col, uZenithColor, t2);
          } else {
            col = mix(uHorizonColor, uGroundColor, smoothstep(0.0, -0.25, h));
          }
          float sunAmt = max(dot(dir, uSunDir), 0.0);
          col += vec3(1.0, 0.99, 0.96) * pow(sunAmt, 24.0) * 0.18;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    })
  );
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  group.add(skyDome);

  // Subtle architectural studio floor datum rings radiating softly under the plinth
  const outerFloorMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe8eff6,
      roughness: 0.96,
      metalness: 0.01,
    })
  );
  const studioFloor = new THREE.Mesh(
    track(new THREE.CircleGeometry(140, 64)),
    outerFloorMat
  );
  studioFloor.rotation.x = -Math.PI / 2;
  studioFloor.position.y = -0.58;
  studioFloor.receiveShadow = true;
  group.add(studioFloor);

  const ringLineMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xcbd5e1,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
    })
  );
  for (const radius of [36, 54, 74]) {
    const ring = new THREE.Mesh(
      track(new THREE.RingGeometry(radius, radius + 0.09, 96)),
      ringLineMat
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -0.55;
    group.add(ring);
  }

  // =========================================================================
  // 2. Beveled Architectural Maquette Plinth (Base Presentation Table)
  // =========================================================================
  const plinthWhiteMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.86,
      metalness: 0.03,
    })
  );
  const plinthFasciaMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.72,
      metalness: 0.08,
    })
  );
  const contourPorcelainMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xeef3f8,
      roughness: 0.88,
      metalness: 0.02,
    })
  );
  const contourStepEdgeMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xdbe4ee,
      roughness: 0.84,
      metalness: 0.04,
    })
  );
  const foliageSageMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x7c9a8e,
      roughness: 0.88,
      metalness: 0.02,
    })
  );
  const urbanBlockMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.78,
      metalness: 0.05,
    })
  );

  // Main upper maquette deck (96m x 22m) with drafted grid top
  const upperDeck = new THREE.Mesh(
    track(new THREE.BoxGeometry(96.0, 0.34, 22.0)),
    mats.terrainBase
  );
  upperDeck.position.set(0.5, -0.18, -0.8);
  upperDeck.receiveShadow = true;
  group.add(upperDeck);

  // Architectural recessed shadow fascia & plinth base trim
  const plinthTrim = new THREE.Mesh(
    track(new THREE.BoxGeometry(97.2, 0.22, 23.2)),
    plinthFasciaMat
  );
  plinthTrim.position.set(0.5, -0.44, -0.8);
  group.add(plinthTrim);

  // Front Datum Scale Ruler & 4-Zone Color Accent Strips along Plinth Front Edge (Z = +10.1)
  const zoneStrips: Array<{ x: number; w: number; hex: number }> = [
    { x: -33.5, w: 20.8, hex: 0x0d9488 }, // 01 Hulu
    { x: -13.0, w: 19.6, hex: 0x0369a1 }, // 02 Pengolahan
    { x: 10.0, w: 25.8, hex: 0x1d4ed8 }, // 03 Transmisi
    { x: 33.8, w: 20.8, hex: 0x334155 }, // 04 Hilir
  ];
  for (const zs of zoneStrips) {
    const stripMat = track(
      new THREE.MeshBasicMaterial({ color: zs.hex })
    );
    const strip = new THREE.Mesh(
      track(new THREE.BoxGeometry(zs.w, 0.08, 0.16)),
      stripMat
    );
    strip.position.set(zs.x, 0.02, 10.15);
    group.add(strip);
  }

  // Instanced KM Scale Tick Marks along front & back edges of the maquette
  const tickGeo = track(new THREE.BoxGeometry(0.06, 0.05, 0.45));
  const tickCount = 49;
  const tickInst = new THREE.InstancedMesh(tickGeo, plinthFasciaMat, tickCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < tickCount; i++) {
    const tx = -46.5 + i * 1.96;
    dummy.position.set(tx, 0.01, 9.8);
    dummy.scale.set(1, 1, i % 4 === 0 ? 1.8 : 1.0);
    dummy.updateMatrix();
    tickInst.setMatrixAt(i, dummy.matrix);
  }
  tickInst.instanceMatrix.needsUpdate = true;
  group.add(tickInst);

  // =========================================================================
  // 3. Stepped White Architectural Topographic Contours (Bromo -> Corridor -> Giri)
  // =========================================================================
  // West Upstream: Layered Bromo-Tengger Volcanic Catchment Contour Terraces (X = -46..-24, Z = -9..-4)
  const westLayers: Array<[number, number, number, number, number, number]> = [
    [-37.5, 0.45, -7.8, 18.0, 0.9, 5.6],
    [-38.5, 1.35, -8.2, 15.2, 0.9, 4.6],
    [-39.4, 2.25, -8.6, 12.4, 0.9, 3.8],
    [-40.5, 3.15, -9.0, 9.2, 0.9, 3.0],
    [-41.4, 4.05, -9.3, 6.2, 0.9, 2.2],
    [-42.0, 4.95, -9.5, 3.6, 0.9, 1.5],
  ];
  for (const [lx, ly, lz, lw, lh, ld] of westLayers) {
    const slab = new THREE.Mesh(
      track(new THREE.BoxGeometry(lw, lh, ld)),
      contourPorcelainMat
    );
    slab.position.set(lx, ly, lz);
    slab.castShadow = budget.enableShadows;
    slab.receiveShadow = true;
    group.add(slab);

    const lip = new THREE.Mesh(
      track(new THREE.BoxGeometry(lw + 0.08, 0.08, ld + 0.08)),
      contourStepEdgeMat
    );
    lip.position.set(lx, ly + lh * 0.5, lz);
    group.add(lip);
  }

  // East Downstream: Bukit Giri Gresik Coastal Hill Contour Terraces (X = +31..+46, Z = -9..-5.5)
  const eastLayers: Array<[number, number, number, number, number, number]> = [
    [38.5, 0.4, -7.8, 16.5, 0.8, 4.8],
    [39.5, 1.2, -8.2, 13.0, 0.8, 3.9],
    [40.4, 2.0, -8.6, 9.5, 0.8, 3.0],
    [41.2, 2.8, -8.9, 5.8, 0.8, 2.1],
  ];
  for (const [lx, ly, lz, lw, lh, ld] of eastLayers) {
    const slab = new THREE.Mesh(
      track(new THREE.BoxGeometry(lw, lh, ld)),
      contourPorcelainMat
    );
    slab.position.set(lx, ly, lz);
    slab.receiveShadow = true;
    group.add(slab);

    const lip = new THREE.Mesh(
      track(new THREE.BoxGeometry(lw + 0.08, 0.08, ld + 0.08)),
      contourStepEdgeMat
    );
    lip.position.set(lx, ly + lh * 0.5, lz);
    group.add(lip);
  }

  // =========================================================================
  // 4. Regional Context Details: Kali Porong River Channel, Toll Corridor & City Blocks
  // =========================================================================
  // Kali Porong / Brantas Waterway crossing transversely under the TBM Microtunneling section (X = +13.2)
  const riverBed = new THREE.Mesh(
    track(new THREE.BoxGeometry(3.8, 0.08, 21.8)),
    contourStepEdgeMat
  );
  riverBed.position.set(13.2, 0.02, -0.8);
  group.add(riverBed);

  const riverWater = new THREE.Mesh(
    track(new THREE.BoxGeometry(3.1, 0.09, 21.6)),
    mats.rawSpringWater
  );
  riverWater.position.set(13.2, 0.06, -0.8);
  group.add(riverWater);

  // Parallel Regional Service / Toll-Road Corridor Ribbon behind Zone 3 (X = -3..+24, Z = -7.2)
  const corridorHighway = new THREE.Mesh(
    track(new THREE.BoxGeometry(28.0, 0.1, 2.2)),
    plinthWhiteMat
  );
  corridorHighway.position.set(10.5, 0.06, -7.2);
  group.add(corridorHighway);

  const highwayBorder = new THREE.Mesh(
    track(new THREE.BoxGeometry(28.0, 0.12, 0.12)),
    plinthFasciaMat
  );
  highwayBorder.position.set(10.5, 0.11, -6.1);
  group.add(highwayBorder);

  // Architectural Scale-Model Urban & Industrial Massing Blocks (Pasuruan, Sidoarjo, Surabaya, PIER, Gresik)
  const massingBlocks: Array<[number, number, number, number, number]> = [
    [-2.0, -8.8, 1.8, 1.3, 1.4], // Pasuruan / PIER industrial massing
    [0.4, -9.0, 2.4, 0.9, 1.6],
    [5.8, -8.9, 1.6, 1.7, 1.4], // Sidoarjo urban massing
    [8.0, -8.7, 2.1, 1.2, 1.5],
    [17.5, -8.8, 1.7, 2.4, 1.5], // Surabaya metropolitan massing
    [19.6, -9.1, 1.5, 3.1, 1.5],
    [21.5, -8.7, 1.8, 1.9, 1.4],
    [43.5, 3.8, 1.4, 1.1, 1.3], // Hilir distribution district blocks
    [43.5, -4.6, 1.6, 1.4, 1.4],
  ];
  for (const [bx, bz, bw, bh, bd] of massingBlocks) {
    const blk = new THREE.Mesh(
      track(new THREE.BoxGeometry(bw, bh, bd)),
      urbanBlockMat
    );
    blk.position.set(bx, bh * 0.5, bz);
    blk.castShadow = budget.enableShadows;
    blk.receiveShadow = true;
    group.add(blk);
  }

  // Stylized Architectural Maquette Trees around Mata Air Umbulan Conservation Zone & Corridor
  const treeCoords: Array<[number, number, number, number]> = [
    [-43.2, 2.0, -5.2, 1.1],
    [-41.8, 2.0, -5.6, 0.95],
    [-35.8, 2.0, -5.1, 1.0],
    [-42.5, 2.0, 4.6, 1.05],
    [-39.8, 2.0, 4.9, 0.85],
    [-25.5, 0.0, 6.8, 0.9],
    [-19.5, 0.0, 6.8, 0.85],
    [3.8, 0.0, 6.5, 0.85],
    [10.2, 0.0, 6.5, 0.95],
    [29.8, 0.0, 6.4, 0.9],
    [36.5, 0.0, 6.4, 1.0],
  ];
  const trunkGeo = track(new THREE.CylinderGeometry(0.06, 0.08, 0.55, 6));
  const crownGeo = track(new THREE.IcosahedronGeometry(0.52, 1));
  const treeInstCrown = new THREE.InstancedMesh(
    crownGeo,
    foliageSageMat,
    treeCoords.length
  );
  const treeInstTrunk = new THREE.InstancedMesh(
    trunkGeo,
    plinthFasciaMat,
    treeCoords.length
  );

  treeCoords.forEach(([tx, ty, tz, ts], idx) => {
    dummy.position.set(tx, ty + 0.27 * ts, tz);
    dummy.scale.setScalar(ts);
    dummy.updateMatrix();
    treeInstTrunk.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(tx, ty + 0.78 * ts, tz);
    dummy.scale.set(ts, ts * 1.15, ts);
    dummy.updateMatrix();
    treeInstCrown.setMatrixAt(idx, dummy.matrix);
  });
  treeInstTrunk.instanceMatrix.needsUpdate = true;
  treeInstCrown.instanceMatrix.needsUpdate = true;
  group.add(treeInstTrunk, treeInstCrown);

  // Distant East Java Architectural Mountain Range Silhouette (Bromo-Semeru -> Arjuno-Welirang -> Bukit Giri)
  const distantRidgeMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe3ecf6,
      roughness: 0.94,
      metalness: 0.01,
    })
  );
  const distantPeaks: Array<[number, number, number, number]> = [
    [-42.0, -18.5, 13.5, 13.0], // Bromo-Tengger-Semeru massif (Hulu West)
    [-29.0, -20.0, 10.8, 12.0],
    [-14.0, -21.0, 12.2, 13.5], // Arjuno-Welirang Pasuruan-Sidoarjo backdrop
    [2.0, -21.5, 7.6, 12.5],
    [18.0, -20.5, 5.2, 11.5], // Surabaya delta low horizon
    [35.0, -18.5, 8.4, 11.5], // Bukit Giri & Gresik limestone ridge (Hilir East)
    [45.0, -17.5, 6.5, 9.0],
  ];
  for (const [px, pz, ph, pr] of distantPeaks) {
    const cone = new THREE.Mesh(
      track(new THREE.ConeGeometry(pr, ph, 7)),
      distantRidgeMat
    );
    cone.position.set(px, ph * 0.5 - 0.55, pz);
    cone.scale.set(1.35, 1.0, 0.55);
    group.add(cone);
  }

  function dispose(): void {
    for (const d of disposables) {
      d.dispose();
    }
  }

  return { group, dispose };
}
