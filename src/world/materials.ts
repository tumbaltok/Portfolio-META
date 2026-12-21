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

function createArchitecturalDraftingGridTexture(): THREE.CanvasTexture | null {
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

  // Matte light studio drafting paper tone
  ctx.fillStyle = '#edf1f5';
  ctx.fillRect(0, 0, 256, 256);

  // Sub-meter hairline drafting grid
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.045)';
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

  // Major datum lines
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.10)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(0, 0, 256, 256);

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(36, 16);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Daylight Architectural & Industrial Maquette PBR Material Library.
 * Calibrated for neutral white studio lighting without artificial neon glow.
 */
export function createIndustrialMaterialLibrary(): IndustrialMaterialLibrary {
  const gridTex = createArchitecturalDraftingGridTexture();
  const disposables: THREE.Material[] = [];
  const track = <T extends THREE.Material>(mat: T): T => {
    disposables.push(mat);
    return mat;
  };

  const terrainBase = track(
    new THREE.MeshStandardMaterial({
      color: 0xedf1f5,
      map: gridTex,
      roughness: 0.94,
      metalness: 0.02,
    })
  );

  const volcanicRock = track(
    new THREE.MeshStandardMaterial({
      color: 0x64707d,
      roughness: 0.92,
      metalness: 0.04,
    })
  );

  const concreteStructural = track(
    new THREE.MeshStandardMaterial({
      color: 0xd5dbe3,
      roughness: 0.85,
      metalness: 0.03,
    })
  );

  const concreteCutawayShell = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xcbd5e1,
      roughness: 0.8,
      metalness: 0.03,
      transparent: false,
      opacity: 1.0,
      side: THREE.DoubleSide,
    })
  );

  const asphaltRoad = track(
    new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.88,
      metalness: 0.05,
    })
  );

  const soilSubsurface = track(
    new THREE.MeshStandardMaterial({
      color: 0x8c7a6b,
      roughness: 0.94,
      metalness: 0.02,
    })
  );

  const pipeBlueSteel = track(
    new THREE.MeshStandardMaterial({
      color: 0x0f5c99,
      roughness: 0.36,
      metalness: 0.45,
    })
  );

  const pipeCutawayShell = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x1368aa,
      roughness: 0.34,
      metalness: 0.42,
      transparent: false,
      opacity: 1.0,
      side: THREE.DoubleSide,
    })
  );

  const pipeMortarLining = track(
    new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      roughness: 0.72,
      metalness: 0.04,
    })
  );

  const pipeExternal3Lpe = track(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.46,
      metalness: 0.25,
    })
  );

  const flangeForgedSteel = track(
    new THREE.MeshStandardMaterial({
      color: 0x1e3a8a,
      roughness: 0.4,
      metalness: 0.62,
    })
  );

  const boltChromateSteel = track(
    new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.28,
      metalness: 0.85,
    })
  );

  const gasketEpdmDark = track(
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.92,
      metalness: 0.04,
    })
  );

  const stainlessSteel = track(
    new THREE.MeshStandardMaterial({
      color: 0xc8d2dc,
      roughness: 0.26,
      metalness: 0.82,
    })
  );

  const ksbPumpRoyalBlue = track(
    new THREE.MeshStandardMaterial({
      color: 0x164e9f,
      roughness: 0.34,
      metalness: 0.52,
    })
  );

  const motorTealIndustrial = track(
    new THREE.MeshStandardMaterial({
      color: 0x115e59,
      roughness: 0.38,
      metalness: 0.48,
    })
  );

  const impellerBronze = track(
    new THREE.MeshStandardMaterial({
      color: 0xb45309,
      roughness: 0.28,
      metalness: 0.78,
      emissive: new THREE.Color(0x78350f),
      emissiveIntensity: 0.1,
    })
  );

  const safetyYellow = track(
    new THREE.MeshStandardMaterial({
      color: 0xd99b07,
      roughness: 0.42,
      metalness: 0.22,
    })
  );

  const safetyOrange = track(
    new THREE.MeshStandardMaterial({
      color: 0xd95b16,
      roughness: 0.42,
      metalness: 0.22,
    })
  );

  const actuatorDarkGrey = track(
    new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.46,
      metalness: 0.58,
    })
  );

  const surgeVesselWhite = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xfafcff,
      roughness: 0.32,
      metalness: 0.1,
      clearcoat: 0.25,
      transparent: false,
      opacity: 1.0,
      side: THREE.DoubleSide,
    })
  );

  const gfsCobaltTank = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x122b49,
      roughness: 0.2,
      metalness: 0.4,
      clearcoat: 0.65,
      clearcoatRoughness: 0.18,
      transparent: false,
      opacity: 1.0,
      side: THREE.DoubleSide,
    })
  );

  const cabinetLightGrey = track(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.5,
      metalness: 0.2,
    })
  );

  const schneiderGreen = track(
    new THREE.MeshStandardMaterial({
      color: 0x15803d,
      roughness: 0.38,
      metalness: 0.18,
      emissive: new THREE.Color(0x166534),
      emissiveIntensity: 0.18,
    })
  );

  const chemicalTankHdpe = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xeef2e6,
      roughness: 0.35,
      metalness: 0.04,
      transparent: true,
      opacity: 0.88,
    })
  );

  const rawSpringWater = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x0284c7,
      roughness: 0.14,
      metalness: 0.06,
      transparent: true,
      opacity: 0.76,
    })
  );

  const treatedWaterCore = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x0369a1,
      emissive: new THREE.Color(0x075985),
      emissiveIntensity: 0.18,
      roughness: 0.18,
      metalness: 0.05,
      transparent: true,
      opacity: 0.84,
    })
  );

  const compressedAirCushion = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x93c5fd,
      roughness: 0.25,
      metalness: 0.0,
      transparent: true,
      opacity: 0.38,
    })
  );

  function setCutawayMode(enabled: boolean): void {
    const shells: Array<{ mat: THREE.MeshPhysicalMaterial; opacity: number }> = [
      { mat: concreteCutawayShell, opacity: 0.24 },
      { mat: pipeCutawayShell, opacity: 0.22 },
      { mat: surgeVesselWhite, opacity: 0.26 },
      { mat: gfsCobaltTank, opacity: 0.24 },
    ];

    for (const item of shells) {
      item.mat.transparent = enabled;
      item.mat.opacity = enabled ? item.opacity : 1.0;
      item.mat.depthWrite = !enabled;
      item.mat.needsUpdate = true;
    }

    treatedWaterCore.emissiveIntensity = enabled ? 0.38 : 0.18;
    impellerBronze.emissiveIntensity = enabled ? 0.32 : 0.1;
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
    highlightEmissive: new THREE.Color(0x0f4c81),
    setCutawayMode,
    dispose,
  };
}
