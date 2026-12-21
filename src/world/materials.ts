import * as THREE from 'three';

export interface IndustrialMaterialLibrary {
  readonly terrainBase: THREE.MeshStandardMaterial;
  readonly volcanicRock: THREE.MeshStandardMaterial;
  readonly concreteStructural: THREE.MeshStandardMaterial;
  readonly concreteCutawayShell: THREE.MeshPhysicalMaterial;
  readonly asphaltRoad: THREE.MeshStandardMaterial;
  readonly soilSubsurface: THREE.MeshStandardMaterial;
  readonly pipeBlueSteel: THREE.MeshStandardMaterial;
  readonly pipeCutawayShell: THREE.MeshPhysicalMaterial;
  readonly pipeMortarLining: THREE.MeshStandardMaterial;
  readonly pipeExternal3Lpe: THREE.MeshStandardMaterial;
  readonly flangeForgedSteel: THREE.MeshStandardMaterial;
  readonly boltChromateSteel: THREE.MeshStandardMaterial;
  readonly gasketEpdmDark: THREE.MeshStandardMaterial;
  readonly stainlessSteel: THREE.MeshStandardMaterial;
  readonly ksbPumpRoyalBlue: THREE.MeshStandardMaterial;
  readonly motorTealIndustrial: THREE.MeshStandardMaterial;
  readonly impellerBronze: THREE.MeshStandardMaterial;
  readonly safetyYellow: THREE.MeshStandardMaterial;
  readonly safetyOrange: THREE.MeshStandardMaterial;
  readonly actuatorDarkGrey: THREE.MeshStandardMaterial;
  readonly surgeVesselWhite: THREE.MeshPhysicalMaterial;
  readonly gfsCobaltTank: THREE.MeshPhysicalMaterial;
  readonly cabinetLightGrey: THREE.MeshStandardMaterial;
  readonly schneiderGreen: THREE.MeshStandardMaterial;
  readonly chemicalTankHdpe: THREE.MeshPhysicalMaterial;
  readonly rawSpringWater: THREE.MeshPhysicalMaterial;
  readonly treatedWaterCore: THREE.MeshPhysicalMaterial;
  readonly compressedAirCushion: THREE.MeshPhysicalMaterial;
  readonly highlightEmissive: THREE.Color;
  setCutawayMode: (enabled: boolean) => void;
  dispose: () => void;
}

function createProceduralGridTexture(): THREE.CanvasTexture | null {
  if (
    typeof document === 'undefined' ||
    (typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent))
  ) {
    return null;
  }
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  let ctx: CanvasRenderingContext2D | null = null;
  try {
    ctx = canvas.getContext('2d');
  } catch {
    return null;
  }
  if (!ctx) return null;

  ctx.fillStyle = '#0a1420';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 256; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(14, 165, 233, 0.18)';
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 0, 256, 256);

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(36, 14);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Creates a shared, memory-efficient PBR material library for all 4 operational zones
 * with instant Cutaway / X-Ray switching so internal impellers, static mixers, water cores,
 * TBM carrier pipes, and surge air cushions can be inspected without rebuilding geometry.
 */
export function createIndustrialMaterialLibrary(): IndustrialMaterialLibrary {
  const gridTex = createProceduralGridTexture();
  const disposables: THREE.Material[] = [];
  const track = <T extends THREE.Material>(mat: T): T => {
    disposables.push(mat);
    return mat;
  };

  const terrainBase = track(
    new THREE.MeshStandardMaterial({
      color: 0x0b1522,
      map: gridTex,
      roughness: 0.88,
      metalness: 0.12,
    })
  );

  const volcanicRock = track(
    new THREE.MeshStandardMaterial({
      color: 0x1e2d2b,
      roughness: 0.92,
      metalness: 0.05,
    })
  );

  const concreteStructural = track(
    new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.82,
      metalness: 0.06,
    })
  );

  const concreteCutawayShell = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xa8b8c8,
      roughness: 0.78,
      metalness: 0.05,
      transparent: false,
      opacity: 1.0,
      side: THREE.DoubleSide,
    })
  );

  const asphaltRoad = track(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.9,
      metalness: 0.08,
    })
  );

  const soilSubsurface = track(
    new THREE.MeshStandardMaterial({
      color: 0x3b2f26,
      roughness: 0.95,
      metalness: 0.02,
    })
  );

  const pipeBlueSteel = track(
    new THREE.MeshStandardMaterial({
      color: 0x0369a1,
      roughness: 0.34,
      metalness: 0.58,
    })
  );

  const pipeCutawayShell = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x0284c7,
      roughness: 0.3,
      metalness: 0.55,
      transparent: false,
      opacity: 1.0,
      side: THREE.DoubleSide,
    })
  );

  const pipeMortarLining = track(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.65,
      metalness: 0.08,
    })
  );

  const pipeExternal3Lpe = track(
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.42,
      metalness: 0.32,
    })
  );

  const flangeForgedSteel = track(
    new THREE.MeshStandardMaterial({
      color: 0x1d4ed8,
      roughness: 0.38,
      metalness: 0.72,
    })
  );

  const boltChromateSteel = track(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.26,
      metalness: 0.88,
    })
  );

  const gasketEpdmDark = track(
    new THREE.MeshStandardMaterial({
      color: 0x111827,
      roughness: 0.92,
      metalness: 0.05,
    })
  );

  const stainlessSteel = track(
    new THREE.MeshStandardMaterial({
      color: 0xdbe4ee,
      roughness: 0.22,
      metalness: 0.9,
    })
  );

  const ksbPumpRoyalBlue = track(
    new THREE.MeshStandardMaterial({
      color: 0x1e40af,
      roughness: 0.32,
      metalness: 0.62,
    })
  );

  const motorTealIndustrial = track(
    new THREE.MeshStandardMaterial({
      color: 0x0f766e,
      roughness: 0.36,
      metalness: 0.56,
    })
  );

  const impellerBronze = track(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.25,
      metalness: 0.85,
      emissive: new THREE.Color(0x451a03),
      emissiveIntensity: 0.2,
    })
  );

  const safetyYellow = track(
    new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      roughness: 0.38,
      metalness: 0.35,
    })
  );

  const safetyOrange = track(
    new THREE.MeshStandardMaterial({
      color: 0xf97316,
      roughness: 0.4,
      metalness: 0.32,
    })
  );

  const actuatorDarkGrey = track(
    new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.42,
      metalness: 0.68,
    })
  );

  const surgeVesselWhite = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xf1f5f9,
      roughness: 0.28,
      metalness: 0.22,
      transparent: false,
      opacity: 1.0,
      side: THREE.DoubleSide,
    })
  );

  const gfsCobaltTank = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x0f2547,
      roughness: 0.16,
      metalness: 0.48,
      clearcoat: 0.75,
      clearcoatRoughness: 0.14,
      transparent: false,
      opacity: 1.0,
      side: THREE.DoubleSide,
    })
  );

  const cabinetLightGrey = track(
    new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.46,
      metalness: 0.35,
    })
  );

  const schneiderGreen = track(
    new THREE.MeshStandardMaterial({
      color: 0x10b981,
      roughness: 0.35,
      metalness: 0.25,
      emissive: new THREE.Color(0x059669),
      emissiveIntensity: 0.35,
    })
  );

  const chemicalTankHdpe = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xd9f99d,
      roughness: 0.28,
      metalness: 0.05,
      transparent: true,
      opacity: 0.84,
    })
  );

  const rawSpringWater = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x06b6d4,
      emissive: new THREE.Color(0x0891b2),
      emissiveIntensity: 0.28,
      roughness: 0.12,
      metalness: 0.08,
      transparent: true,
      opacity: 0.82,
    })
  );

  const treatedWaterCore = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      emissive: new THREE.Color(0x0284c7),
      emissiveIntensity: 0.45,
      roughness: 0.15,
      metalness: 0.05,
      transparent: true,
      opacity: 0.88,
    })
  );

  const compressedAirCushion = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      emissive: new THREE.Color(0x7dd3fc),
      emissiveIntensity: 0.22,
      roughness: 0.2,
      metalness: 0.0,
      transparent: true,
      opacity: 0.42,
    })
  );

  function setCutawayMode(enabled: boolean): void {
    const shells: Array<{ mat: THREE.MeshPhysicalMaterial; opacity: number }> = [
      { mat: concreteCutawayShell, opacity: 0.22 },
      { mat: pipeCutawayShell, opacity: 0.24 },
      { mat: surgeVesselWhite, opacity: 0.24 },
      { mat: gfsCobaltTank, opacity: 0.26 },
    ];

    for (const item of shells) {
      item.mat.transparent = enabled;
      item.mat.opacity = enabled ? item.opacity : 1.0;
      item.mat.depthWrite = !enabled;
      item.mat.needsUpdate = true;
    }

    treatedWaterCore.emissiveIntensity = enabled ? 0.85 : 0.45;
    impellerBronze.emissiveIntensity = enabled ? 0.65 : 0.2;
  }

  function dispose(): void {
    gridTex?.dispose();
    for (const m of disposables) {
      m.dispose();
    }
  }

  return {
    terrainBase,
    volcanicRock,
    concreteStructural,
    concreteCutawayShell,
    asphaltRoad,
    soilSubsurface,
    pipeBlueSteel,
    pipeCutawayShell,
    pipeMortarLining,
    pipeExternal3Lpe,
    flangeForgedSteel,
    boltChromateSteel,
    gasketEpdmDark,
    stainlessSteel,
    ksbPumpRoyalBlue,
    motorTealIndustrial,
    impellerBronze,
    safetyYellow,
    safetyOrange,
    actuatorDarkGrey,
    surgeVesselWhite,
    gfsCobaltTank,
    cabinetLightGrey,
    schneiderGreen,
    chemicalTankHdpe,
    rawSpringWater,
    treatedWaterCore,
    compressedAirCushion,
    highlightEmissive: new THREE.Color(0x38bdf8),
    setCutawayMode,
    dispose,
  };
}
