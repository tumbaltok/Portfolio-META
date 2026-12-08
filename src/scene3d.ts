import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { computeTargetDpr, type RenderMode } from './performance';

export type CameraPreset = 'overview' | 'pump' | 'surge' | 'scada';

export interface Hero3DController {
  setPreset: (preset: CameraPreset) => void;
  setActiveStation: (station: 'umbulan' | 'booster') => void;
  setFlowIntensity: (intensity: number) => void;
  dispose: () => void;
}

interface CameraTarget {
  position: THREE.Vector3;
  lookAt: THREE.Vector3;
}

const CAMERA_PRESETS: Record<CameraPreset, CameraTarget> = {
  overview: {
    position: new THREE.Vector3(5.6, 3.35, 6.2),
    lookAt: new THREE.Vector3(0.0, 0.85, 0.0),
  },
  pump: {
    position: new THREE.Vector3(-2.6, 2.05, 4.1),
    lookAt: new THREE.Vector3(-1.35, 0.72, 0.2),
  },
  surge: {
    position: new THREE.Vector3(3.1, 2.65, 4.4),
    lookAt: new THREE.Vector3(1.7, 1.35, -0.35),
  },
  scada: {
    position: new THREE.Vector3(-0.2, 2.25, 4.65),
    lookAt: new THREE.Vector3(-0.45, 1.05, -1.05),
  },
};

/**
 * Generates a crisp procedural Schneider Electric HMI & panel canvas texture
 * without requiring external image assets.
 */
function createHmiCanvasTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#071324';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Header bar (Schneider Electric green + industrial slate)
    ctx.fillStyle = '#0f2744';
    ctx.fillRect(16, 16, 480, 54);
    ctx.fillStyle = '#3dcd58';
    ctx.fillRect(16, 16, 10, 54);

    ctx.fillStyle = '#e2f1ff';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('SCHNEIDER PLC / SCADA', 38, 44);
    ctx.fillStyle = '#7dd3fc';
    ctx.font = '13px monospace';
    ctx.fillText('MODICON M580 • 18 RTU ONLINE', 38, 62);

    // Metric blocks
    const boxes = [
      { label: 'DEBIT TRANSMISI', value: '4.000 L/s', color: '#38bdf8', x: 20, y: 92 },
      { label: 'PANEL MCC / VFD', value: '380V • 1000A', color: '#3dcd58', x: 264, y: 92 },
      { label: 'MOTOR POMPA', value: '450 kW • 50Hz', color: '#fbbf24', x: 20, y: 194 },
      { label: 'TEKANAN & SURGE', value: '12.4 bar OK', color: '#34d399', x: 264, y: 194 },
    ];

    for (const box of boxes) {
      ctx.fillStyle = '#0c1e36';
      ctx.strokeStyle = '#1e426c';
      ctx.lineWidth = 2;
      ctx.fillRect(box.x, box.y, 224, 84);
      ctx.strokeRect(box.x, box.y, 224, 84);

      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold 13px sans-serif';
      ctx.fillText(box.label, box.x + 14, box.y + 28);

      ctx.fillStyle = box.color;
      ctx.font = 'bold 24px monospace';
      ctx.fillText(box.value, box.x + 14, box.y + 64);
    }

    // Telemetry waveform footer
    ctx.fillStyle = '#0a192e';
    ctx.fillRect(20, 294, 468, 68);
    ctx.strokeStyle = '#0ea5e9';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = 32; x <= 476; x += 12) {
      const y = 328 + Math.sin(x * 0.045) * 14 + Math.cos(x * 0.09) * 5;
      if (x === 32) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Creates a clean technical grid floor texture matching the light sky/slate theme.
 */
function createFloorGridTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#f0f7ff';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = 'rgba(14, 165, 233, 0.16)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 512; i += 32) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 512);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(512, i);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(2, 132, 199, 0.26)';
    ctx.lineWidth = 2;
    ctx.strokeRect(0, 0, 512, 512);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Adds a flanged pipe segment with bolted stainless collar rings between two points or along X.
 */
function createFlangedSteelPipe(
  radius: number,
  length: number,
  steelMat: THREE.Material,
  flangeMat: THREE.Material
): THREE.Group {
  const group = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, 28), steelMat);
  body.rotation.z = Math.PI / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  const flangeOffsets = [-length / 2 + 0.04, length / 2 - 0.04];
  for (const offset of flangeOffsets) {
    const flange = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 1.24, radius * 1.24, 0.07, 28),
      flangeMat
    );
    flange.rotation.z = Math.PI / 2;
    flange.position.x = offset;
    flange.castShadow = true;
    group.add(flange);
  }

  return group;
}

/**
 * Lazy-loaded Three.js 3D Hero scene depicting PT. META Adhya Tirta Umbulan's
 * 450 kW / 380V / 1000A pump station, Ø 1800 mm carbon steel header with cutaway flow,
 * anti-water-hammer Surge Tank, and Schneider Electric PLC/SCADA telemetry rack.
 */
export function initHero3DScene(
  canvas: HTMLCanvasElement,
  mode: Exclude<RenderMode, '2d-fallback'>,
  onFirstFrame?: () => void
): Hero3DController {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: mode === 'full-3d',
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(computeTargetDpr(window.devicePixelRatio || 1, mode));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = mode === 'full-3d';
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTexture;

  const camera = new THREE.PerspectiveCamera(40, 16 / 10, 0.1, 60);
  camera.position.copy(CAMERA_PRESETS.overview.position);
  camera.lookAt(CAMERA_PRESETS.overview.lookAt);

  // Studio + industrial lighting
  const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x1e293b, 0.75);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xffffff, 2.1);
  keyLight.position.set(5.5, 8.5, 6.0);
  keyLight.castShadow = mode === 'full-3d';
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 22;
  keyLight.shadow.camera.left = -6;
  keyLight.shadow.camera.right = 6;
  keyLight.shadow.camera.top = 6;
  keyLight.shadow.camera.bottom = -6;
  keyLight.shadow.bias = -0.0006;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.35);
  rimLight.position.set(-5.0, 4.5, -4.5);
  scene.add(rimLight);

  const waterBounceLight = new THREE.PointLight(0x0ea5e9, 1.4, 8);
  waterBounceLight.position.set(0.2, 0.9, 1.4);
  scene.add(waterBounceLight);

  // Shared PBR Materials
  const carbonSteelMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.78,
    roughness: 0.28,
  });
  const protectiveCoatMat = new THREE.MeshStandardMaterial({
    color: 0x0369a1,
    metalness: 0.45,
    roughness: 0.34,
  });
  const stainlessMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    metalness: 0.88,
    roughness: 0.2,
  });
  const pumpBlueMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    metalness: 0.56,
    roughness: 0.26,
  });
  const motorDarkMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.65,
    roughness: 0.36,
  });
  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    metalness: 0.05,
    roughness: 0.85,
  });
  const glassCutawayMat = new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.26,
    roughness: 0.08,
    metalness: 0.05,
    transmission: 0.55,
    ior: 1.48,
  });
  const waterCoreMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    emissive: 0x0284c7,
    emissiveIntensity: 0.65,
    transparent: true,
    opacity: 0.78,
    roughness: 0.15,
  });
  const schneiderGreenMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x16a34a,
    emissiveIntensity: 0.9,
    roughness: 0.3,
  });

  // Main station assembly
  const stationGroup = new THREE.Group();
  scene.add(stationGroup);

  // Base Floor Grid
  const floorTex = createFloorGridTexture();
  const floorPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 12),
    new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.82,
      metalness: 0.08,
    })
  );
  floorPlane.rotation.x = -Math.PI / 2;
  floorPlane.position.y = 0;
  floorPlane.receiveShadow = true;
  stationGroup.add(floorPlane);

  // Raised concrete foundation deck
  const mainDeck = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.18, 3.9), concreteMat);
  mainDeck.position.set(0.1, 0.09, -0.1);
  mainDeck.receiveShadow = true;
  mainDeck.castShadow = true;
  stationGroup.add(mainDeck);

  // 1. Carbon Steel 97 KM Main Transmission Header (Ø 1.800 mm scale) with Glass Cutaway
  const headerGroup = new THREE.Group();
  headerGroup.position.set(0.2, 0.88, 0.82);
  stationGroup.add(headerGroup);

  const leftSteelPipe = createFlangedSteelPipe(0.32, 1.8, carbonSteelMat, stainlessMat);
  leftSteelPipe.position.x = -2.0;
  headerGroup.add(leftSteelPipe);

  const rightSteelPipe = createFlangedSteelPipe(0.32, 1.9, protectiveCoatMat, stainlessMat);
  rightSteelPipe.position.x = 2.05;
  headerGroup.add(rightSteelPipe);

  // Central glass cutaway revealing internal epoxy lining & pressurized water stream
  const cutawayShell = new THREE.Mesh(
    new THREE.CylinderGeometry(0.33, 0.33, 2.2, 32, 1, true),
    glassCutawayMat
  );
  cutawayShell.rotation.z = Math.PI / 2;
  headerGroup.add(cutawayShell);

  const waterStreamMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.25, 0.25, 2.25, 24),
    waterCoreMat
  );
  waterStreamMesh.rotation.z = Math.PI / 2;
  headerGroup.add(waterStreamMesh);

  // Pipe support saddles
  for (const sx of [-2.2, -0.95, 1.15, 2.45]) {
    const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.56, 0.42), motorDarkMat);
    saddle.position.set(sx, -0.44, 0);
    saddle.castShadow = true;
    headerGroup.add(saddle);
  }

  // 2. Two Visible 450 kW Split-Case Pump Units (representing 9x Umbulan / 5x Booster bank)
  const rotorShafts: THREE.Object3D[] = [];
  const valveGlowRings: THREE.Mesh[] = [];

  const pumpOffsets = [-1.95, -0.7];
  pumpOffsets.forEach((px, idx) => {
    const pumpUnit = new THREE.Group();
    pumpUnit.position.set(px, 0.2, -0.25);

    // Steel skid plinth
    const skid = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.14, 1.45), motorDarkMat);
    skid.position.y = 0.07;
    skid.castShadow = true;
    skid.receiveShadow = true;
    pumpUnit.add(skid);

    // KSB RDLO-style Split-Case Volute Pump Casing
    const voluteBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.28, 0.44, 24),
      pumpBlueMat
    );
    voluteBody.position.set(0, 0.42, 0.26);
    voluteBody.castShadow = true;
    pumpUnit.add(voluteBody);

    const voluteCollar = new THREE.Mesh(
      new THREE.TorusGeometry(0.27, 0.045, 12, 24),
      stainlessMat
    );
    voluteCollar.rotation.x = Math.PI / 2;
    voluteCollar.position.set(0, 0.42, 0.26);
    pumpUnit.add(voluteCollar);

    // 450 kW / 380V Finned Electric Motor
    const motorHousing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 0.62, 20),
      idx === 0 ? pumpBlueMat : motorDarkMat
    );
    motorHousing.rotation.x = Math.PI / 2;
    motorHousing.position.set(0, 0.4, -0.35);
    motorHousing.castShadow = true;
    pumpUnit.add(motorHousing);

    // Cooling fins along motor
    for (let f = -0.22; f <= 0.22; f += 0.09) {
      const fin = new THREE.Mesh(
        new THREE.CylinderGeometry(0.265, 0.265, 0.025, 20),
        stainlessMat
      );
      fin.rotation.x = Math.PI / 2;
      fin.position.set(0, 0.4, -0.35 + f);
      pumpUnit.add(fin);
    }

    // Coupling shaft that rotates smoothly
    const shaft = new THREE.Mesh(
      new THREE.BoxGeometry(0.09, 0.09, 0.28),
      stainlessMat
    );
    shaft.position.set(0, 0.4, 0.03);
    pumpUnit.add(shaft);
    rotorShafts.push(shaft);

    // Discharge riser pipe from pump to Main Carbon Steel Header
    const riser = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.96, 18),
      protectiveCoatMat
    );
    riser.rotation.x = Math.PI / 2;
    riser.position.set(0, 0.68, 0.68);
    riser.castShadow = true;
    pumpUnit.add(riser);

    const verticalRiser = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.36, 18),
      protectiveCoatMat
    );
    verticalRiser.position.set(0, 0.56, 0.26);
    pumpUnit.add(verticalRiser);

    // Motorized Valve Actuator + Glowing Telemetry Ring
    const actuator = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.2, 0.2),
      motorDarkMat
    );
    actuator.position.set(0, 0.92, 0.58);
    pumpUnit.add(actuator);

    const valveRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.13, 0.024, 10, 20),
      schneiderGreenMat
    );
    valveRing.position.set(0, 0.68, 0.58);
    pumpUnit.add(valveRing);
    valveGlowRings.push(valveRing);

    stationGroup.add(pumpUnit);
  });

  // 3. Surge Tank (Anti-Water Hammer Vertical Pressure Vessel)
  const surgeGroup = new THREE.Group();
  surgeGroup.position.set(1.85, 0.18, -0.45);
  stationGroup.add(surgeGroup);

  const surgeBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.56, 0.56, 1.85, 28),
    protectiveCoatMat
  );
  surgeBody.position.y = 1.25;
  surgeBody.castShadow = true;
  surgeBody.receiveShadow = true;
  surgeGroup.add(surgeBody);

  const surgeTopDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.56, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2),
    protectiveCoatMat
  );
  surgeTopDome.position.y = 2.175;
  surgeTopDome.castShadow = true;
  surgeGroup.add(surgeTopDome);

  const surgeBottomDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.56, 28, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
    carbonSteelMat
  );
  surgeBottomDome.position.y = 0.325;
  surgeGroup.add(surgeBottomDome);

  // Sight-glass water level cushion indicator on Surge Tank
  const sightGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.06, 1.3, 14),
    glassCutawayMat
  );
  sightGlass.position.set(-0.35, 1.25, 0.45);
  surgeGroup.add(sightGlass);

  const surgeWaterLevel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.042, 0.042, 0.72, 12),
    waterCoreMat
  );
  surgeWaterLevel.position.set(-0.35, 1.0, 0.45);
  surgeGroup.add(surgeWaterLevel);

  // 4 Support steel legs under Surge Tank
  const legAngles = [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4];
  for (const angle of legAngles) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 0.75, 12), carbonSteelMat);
    leg.position.set(Math.cos(angle) * 0.42, 0.37, Math.sin(angle) * 0.42);
    leg.castShadow = true;
    surgeGroup.add(leg);
  }

  // Pipe connecting Surge Tank to Main Header
  const surgeConnector = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.16, 1.35, 18),
    carbonSteelMat
  );
  surgeConnector.rotation.x = Math.PI / 2;
  surgeConnector.position.set(0, 0.7, 0.65);
  surgeConnector.castShadow = true;
  surgeGroup.add(surgeConnector);

  // 4. Schneider Electric 1.000A MCC / VFD + PLC Modicon Panel Cabinet
  const scadaCabinet = new THREE.Group();
  scadaCabinet.position.set(-0.38, 0.18, -1.42);
  stationGroup.add(scadaCabinet);

  const cabinetChassis = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 1.65, 0.56),
    motorDarkMat
  );
  cabinetChassis.position.y = 0.83;
  cabinetChassis.castShadow = true;
  cabinetChassis.receiveShadow = true;
  scadaCabinet.add(cabinetChassis);

  // Schneider green trim stripe across top of MCC/PLC panel
  const schneiderStrip = new THREE.Mesh(
    new THREE.BoxGeometry(1.77, 0.08, 0.58),
    schneiderGreenMat
  );
  schneiderStrip.position.y = 1.62;
  scadaCabinet.add(schneiderStrip);

  // Glowing Live HMI Display mounted on cabinet front
  const hmiTexture = createHmiCanvasTexture();
  const hmiScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(1.42, 1.04),
    new THREE.MeshBasicMaterial({ map: hmiTexture })
  );
  hmiScreen.position.set(0, 0.96, 0.286);
  scadaCabinet.add(hmiScreen);

  // 5. Pressurized Flow Particles inside the 97 KM Main Pipe Cutaway & SCADA Signal Arc
  const particleCount = mode === 'full-3d' ? 90 : 45;
  const particlePositions = new Float32Array(particleCount * 3);
  const particleSpeeds = new Float32Array(particleCount);
  for (let i = 0; i < particleCount; i++) {
    particlePositions[i * 3] = (Math.random() - 0.5) * 4.8;
    particlePositions[i * 3 + 1] = (Math.random() - 0.5) * 0.36;
    particlePositions[i * 3 + 2] = (Math.random() - 0.5) * 0.36;
    particleSpeeds[i] = 0.9 + Math.random() * 1.1;
  }

  const particleGeo = new THREE.BufferGeometry();
  particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
  const particleMat = new THREE.PointsMaterial({
    color: 0xe0f2fe,
    size: mode === 'full-3d' ? 0.085 : 0.1,
    transparent: true,
    opacity: 0.95,
  });
  const flowParticles = new THREE.Points(particleGeo, particleMat);
  headerGroup.add(flowParticles);

  // Interactive State: Preset transitions, Mouse Parallax, Drag Orbit & Scroll Response
  let currentPreset: CameraPreset = 'overview';
  const currentLookAt = CAMERA_PRESETS.overview.lookAt.clone();
  let pointerX = 0;
  let pointerY = 0;
  let scrollProgress = 0;
  let flowIntensity = 1;
  let isDragging = false;
  let dragYaw = 0;
  let dragPitch = 0;
  let lastDragX = 0;
  let lastDragY = 0;

  let isVisible = true;
  let isTabHidden = typeof document !== 'undefined' && document.hidden;
  let rafId: number | null = null;
  let firstFrameSent = false;

  const onPointerMove = (e: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    if (isDragging) {
      const dx = e.clientX - lastDragX;
      const dy = e.clientY - lastDragY;
      lastDragX = e.clientX;
      lastDragY = e.clientY;
      dragYaw = Math.max(-0.65, Math.min(0.65, dragYaw - dx * 0.0045));
      dragPitch = Math.max(-0.22, Math.min(0.35, dragPitch + dy * 0.0035));
      return;
    }

    pointerX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    pointerY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
  };

  const onPointerDown = (e: PointerEvent) => {
    isDragging = true;
    lastDragX = e.clientX;
    lastDragY = e.clientY;
  };

  const onPointerUp = () => {
    isDragging = false;
  };

  const onScroll = () => {
    const heroH = Math.max(400, window.innerHeight || 720);
    scrollProgress = Math.max(0, Math.min(1, window.scrollY / heroH));
  };

  const onPipelineProgress = (ev: Event) => {
    const detail = (ev as CustomEvent<{ progress?: number }>).detail;
    if (detail && typeof detail.progress === 'number') {
      flowIntensity = 1 + detail.progress * 0.45;
    }
  };

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('umbulan:pipeline-progress', onPipelineProgress);

  // Resize observer keeps canvas crisp without layout thrashing
  const updateSize = () => {
    const parent = canvas.parentElement;
    if (!parent) return;
    const width = Math.max(240, parent.clientWidth);
    const height = Math.max(200, parent.clientHeight);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  };
  updateSize();

  const resizeObserver =
    typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateSize) : null;
  if (resizeObserver && canvas.parentElement) {
    resizeObserver.observe(canvas.parentElement);
  }

  const intersectionObserver =
    typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(
          (entries) => {
            isVisible = Boolean(entries[0]?.isIntersecting);
            if (isVisible && !isTabHidden && rafId === null) {
              lastTime = performance.now();
              rafId = requestAnimationFrame(animate);
            }
          },
          { threshold: 0.05 }
        )
      : null;
  intersectionObserver?.observe(canvas);

  const onVisibilityChange = () => {
    isTabHidden = document.hidden;
    if (!isTabHidden && isVisible && rafId === null) {
      lastTime = performance.now();
      rafId = requestAnimationFrame(animate);
    }
  };
  document.addEventListener('visibilitychange', onVisibilityChange);

  let lastTime = performance.now();
  let elapsed = 0;

  function animate(now: number): void {
    if (!isVisible || isTabHidden) {
      rafId = null;
      return;
    }

    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    elapsed += dt;

    // Spin pump couplings according to active flow intensity
    for (const shaft of rotorShafts) {
      shaft.rotation.z += dt * 7.5 * flowIntensity;
    }

    // Gentle Surge Tank hydraulic cushion damping oscillation
    surgeWaterLevel.position.y = 1.0 + Math.sin(elapsed * 2.2) * 0.08;
    surgeWaterLevel.scale.y = 1 + Math.sin(elapsed * 2.2) * 0.12;

    // Pulse motorized valve SCADA telemetry ring
    const pulse = 0.7 + 0.35 * Math.sin(elapsed * 3.4);
    schneiderGreenMat.emissiveIntensity = pulse;

    // Animate pressurized water particles inside carbon steel pipe
    const posAttr = particleGeo.getAttribute('position') as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    for (let i = 0; i < particleCount; i++) {
      arr[i * 3] += dt * particleSpeeds[i] * 1.45 * flowIntensity;
      if (arr[i * 3] > 2.4) {
        arr[i * 3] = -2.4;
      }
    }
    posAttr.needsUpdate = true;

    // Smooth mouse parallax + scroll camera elevation + bounded drag orbit
    const target = CAMERA_PRESETS[currentPreset];
    const targetCamPos = target.position.clone();
    targetCamPos.x += pointerX * 0.45 + Math.sin(dragYaw) * 1.35;
    targetCamPos.y += -pointerY * 0.25 + scrollProgress * 0.75 + dragPitch * 1.4;
    targetCamPos.z += scrollProgress * 0.65 - (1 - Math.cos(dragYaw)) * 0.8;

    camera.position.lerp(targetCamPos, Math.min(1, dt * 4.5));
    currentLookAt.lerp(target.lookAt, Math.min(1, dt * 4.5));
    camera.lookAt(currentLookAt);

    renderer.render(scene, camera);

    if (!firstFrameSent) {
      firstFrameSent = true;
      onFirstFrame?.();
    }

    rafId = requestAnimationFrame(animate);
  }

  rafId = requestAnimationFrame(animate);

  return {
    setPreset(preset: CameraPreset) {
      currentPreset = preset;
      dragYaw = 0;
      dragPitch = 0;
    },
    setActiveStation(station: 'umbulan' | 'booster') {
      pumpBlueMat.color.setHex(station === 'umbulan' ? 0x0284c7 : 0x0ea5e9);
      flowIntensity = station === 'umbulan' ? 1.15 : 0.95;
    },
    setFlowIntensity(intensity: number) {
      flowIntensity = Math.max(0.25, Math.min(2.0, intensity));
    },
    dispose() {
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('umbulan:pipeline-progress', onPipelineProgress);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
      envTexture.dispose();
      hmiTexture.dispose();
      floorTex.dispose();
      pmrem.dispose();
      renderer.dispose();
    },
  };
}
