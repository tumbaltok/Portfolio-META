import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  projectWorldToScreen,
  type CameraFocusTarget,
} from './operationalDemos';
import { computeTargetDpr, type RenderMode } from './performance';

export interface HotspotUpdatePayload {
  id: CameraFocusTarget;
  x: number;
  y: number;
  visible: boolean;
}

export interface Workcell3DOptions {
  mode: Exclude<RenderMode, '2d-fallback'>;
  onFirstFrame?: () => void;
  onHotspotsUpdate?: (points: HotspotUpdatePayload[]) => void;
}

export interface Workcell3DController {
  setCameraFocus: (focus: CameraFocusTarget, instant?: boolean) => void;
  setXRayMode: (enabled: boolean) => void;
  setFollowCamera: (enabled: boolean) => void;
  syncOperationalState: (params: {
    stationId: 'umbulan' | 'booster';
    activeUnits: number;
    frequencyHz: number;
    valveOpenPercent: number;
    flowLps: number;
    pressureBar: number;
    currentPerPanelA: number;
    surgeAbsorptionPercent: number;
  }) => void;
  dispose: () => void;
}

interface FocusPose {
  position: THREE.Vector3;
  target: THREE.Vector3;
}

const WORKCELL_FOCUS_POSES: Record<CameraFocusTarget, FocusPose> = {
  overview: {
    position: new THREE.Vector3(6.8, 4.1, 7.6),
    target: new THREE.Vector3(0.0, 1.15, -0.25),
  },
  pump: {
    position: new THREE.Vector3(-4.0, 2.35, 4.35),
    target: new THREE.Vector3(-1.85, 0.8, 0.05),
  },
  mcc: {
    position: new THREE.Vector3(-0.35, 2.45, 3.65),
    target: new THREE.Vector3(-0.35, 1.45, -1.85),
  },
  surge: {
    position: new THREE.Vector3(4.5, 2.7, 3.9),
    target: new THREE.Vector3(2.55, 1.55, -0.55),
  },
  pipe: {
    position: new THREE.Vector3(1.15, 2.2, 5.2),
    target: new THREE.Vector3(0.35, 0.92, 1.35),
  },
  valve: {
    position: new THREE.Vector3(-1.4, 2.1, 4.1),
    target: new THREE.Vector3(-1.35, 1.05, 0.72),
  },
};

function createBacklitWallSignTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 360;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#07131f';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle scanline grid
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.09)';
    ctx.lineWidth = 1;
    for (let y = 0; y < canvas.height; y += 18) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }

    // Glowing top accent
    const grad = ctx.createLinearGradient(0, 0, canvas.width, 0);
    grad.addColorStop(0, '#0ea5e9');
    grad.addColorStop(0.5, '#38bdf8');
    grad.addColorStop(1, '#22c55e');
    ctx.fillStyle = grad;
    ctx.fillRect(32, 26, canvas.width - 64, 6);

    ctx.fillStyle = '#e2f1ff';
    ctx.font = 'bold 42px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('OPERATIONAL WORKCELL', canvas.width / 2, 102);

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 20px monospace';
    ctx.fillText(
      'PT. META ADHYA TIRTA UMBULAN  •  SCHNEIDER ELECTRIC PLC & SCADA',
      canvas.width / 2,
      146
    );

    const panels = [
      { label: '01 / STASIUN UTAMA', spec: '9 UNIT × 500 L/s • 450 kW' },
      { label: '02 / STASIUN BOOSTER', spec: '5 UNIT × 250 L/s • 380V 1000A' },
      { label: '03 / TRANSMISI BAJA', spec: '97 KM • Ø 1800–1100 mm • SURGE' },
    ];

    panels.forEach((p, idx) => {
      const x = 44 + idx * 320;
      ctx.fillStyle = 'rgba(15, 39, 68, 0.85)';
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
      ctx.lineWidth = 2;
      ctx.fillRect(x, 192, 296, 118);
      ctx.strokeRect(x, 192, 296, 118);

      ctx.fillStyle = '#7dd3fc';
      ctx.font = 'bold 16px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(p.label, x + 18, 232);

      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 17px sans-serif';
      ctx.fillText(p.spec, x + 18, 272);
    });
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createDarkEpoxyFloorTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0b141e';
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.12)';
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
    ctx.strokeStyle = 'rgba(14, 165, 233, 0.25)';
    ctx.lineWidth = 2;
    ctx.strokeRect(0, 0, 512, 512);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createDynamicScadaTexture(): {
  texture: THREE.CanvasTexture;
  redraw: (data: {
    stationId: 'umbulan' | 'booster';
    flowLps: number;
    pressureBar: number;
    currentPerPanelA: number;
    frequencyHz: number;
    valveOpenPercent: number;
    activeUnits: number;
  }) => void;
} {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;

  const redraw = (data: {
    stationId: 'umbulan' | 'booster';
    flowLps: number;
    pressureBar: number;
    currentPerPanelA: number;
    frequencyHz: number;
    valveOpenPercent: number;
    activeUnits: number;
  }) => {
    if (!ctx) return;
    ctx.fillStyle = '#06101c';
    ctx.fillRect(0, 0, 512, 384);

    ctx.fillStyle = '#0c2138';
    ctx.fillRect(14, 14, 484, 56);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(14, 14, 10, 56);

    ctx.fillStyle = '#f1f5f9';
    ctx.font = 'bold 20px monospace';
    ctx.fillText(
      data.stationId === 'umbulan' ? 'UMBULAN MAIN MCC • 1000A' : 'BOOSTER MCC • 1000A',
      34,
      43
    );
    ctx.fillStyle = '#38bdf8';
    ctx.font = '13px monospace';
    ctx.fillText(`SCHNEIDER MODICON PLC • ${data.activeUnits} PUMP DUTY`, 34, 62);

    const tiles = [
      { k: 'DEBIT', v: `${data.flowLps} L/s`, c: '#38bdf8', x: 18, y: 88 },
      { k: 'TEKANAN', v: `${data.pressureBar.toFixed(1)} bar`, c: '#22d3ee', x: 262, y: 88 },
      { k: 'ARUS MCC', v: `${data.currentPerPanelA} A`, c: '#fbbf24', x: 18, y: 188 },
      { k: 'VFD / VALVE', v: `${data.frequencyHz.toFixed(1)}Hz/${data.valveOpenPercent}%`, c: '#4ade80', x: 262, y: 188 },
    ];

    for (const tile of tiles) {
      ctx.fillStyle = '#0b1c30';
      ctx.strokeStyle = '#1e3a5f';
      ctx.lineWidth = 2;
      ctx.fillRect(tile.x, tile.y, 230, 86);
      ctx.strokeRect(tile.x, tile.y, 230, 86);

      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold 13px sans-serif';
      ctx.fillText(tile.k, tile.x + 14, tile.y + 28);

      ctx.fillStyle = tile.c;
      ctx.font = 'bold 24px monospace';
      ctx.fillText(tile.v, tile.x + 14, tile.y + 66);
    }

    ctx.fillStyle = '#091829';
    ctx.fillRect(18, 290, 474, 76);
    ctx.fillStyle = '#4ade80';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('380 V • 450 kW / UNIT • 18 RTU ONLINE • SURGE OK', 30, 336);
    texture.needsUpdate = true;
  };

  redraw({
    stationId: 'umbulan',
    flowLps: 4000,
    pressureBar: 12.4,
    currentPerPanelA: 865,
    frequencyHz: 50,
    valveOpenPercent: 100,
    activeUnits: 8,
  });

  return { texture, redraw };
}

/**
 * Adds a bolted industrial flange ring with individual hex bolt heads around the circumference.
 */
function createBoltedFlange(
  pipeRadius: number,
  flangeMat: THREE.Material,
  boltMat: THREE.Material,
  boltCount = 10
): THREE.Group {
  const flange = new THREE.Group();
  const ring = new THREE.Mesh(
    new THREE.CylinderGeometry(pipeRadius * 1.28, pipeRadius * 1.28, 0.08, 28),
    flangeMat
  );
  ring.rotation.z = Math.PI / 2;
  ring.castShadow = true;
  flange.add(ring);

  for (let i = 0; i < boltCount; i++) {
    const a = (i / boltCount) * Math.PI * 2;
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.11, 6), boltMat);
    bolt.rotation.z = Math.PI / 2;
    bolt.position.set(0, Math.cos(a) * pipeRadius * 1.14, Math.sin(a) * pipeRadius * 1.14);
    flange.add(bolt);
  }
  return flange;
}

/**
 * Full Spline-Kinematics-Lab-inspired Operational Digital Twin 3D Workcell
 * for PT. META Adhya Tirta Umbulan.
 */
export function initOperationalWorkcell(
  canvas: HTMLCanvasElement,
  options: Workcell3DOptions
): Workcell3DController {
  const { mode, onFirstFrame, onHotspotsUpdate } = options;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: mode === 'full-3d',
    alpha: false,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(computeTargetDpr(window.devicePixelRatio || 1, mode));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = mode === 'full-3d';
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x071019);
  scene.fog = new THREE.FogExp2(0x071019, 0.032);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTexture;

  const camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.1, 80);
  camera.position.copy(WORKCELL_FOCUS_POSES.overview.position);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.target.copy(WORKCELL_FOCUS_POSES.overview.target);
  controls.minDistance = 2.8;
  controls.maxDistance = 13.5;
  controls.minPolarAngle = 0.25;
  controls.maxPolarAngle = Math.PI / 2 - 0.06;

  // Studio Industrial Lighting (matching Kinematics Lab overhead bar + cool accent rim)
  scene.add(new THREE.HemisphereLight(0xbae6fd, 0x09111b, 0.65));

  const overheadKeyLight = new THREE.DirectionalLight(0xf8fafc, 2.35);
  overheadKeyLight.position.set(3.5, 9.0, 5.5);
  overheadKeyLight.castShadow = mode === 'full-3d';
  overheadKeyLight.shadow.mapSize.set(1024, 1024);
  overheadKeyLight.shadow.camera.near = 1;
  overheadKeyLight.shadow.camera.far = 26;
  overheadKeyLight.shadow.camera.left = -7;
  overheadKeyLight.shadow.camera.right = 7;
  overheadKeyLight.shadow.camera.top = 7;
  overheadKeyLight.shadow.camera.bottom = -7;
  overheadKeyLight.shadow.bias = -0.0005;
  scene.add(overheadKeyLight);

  const cyanRimLight = new THREE.DirectionalLight(0x38bdf8, 1.45);
  cyanRimLight.position.set(-6.0, 4.5, -4.5);
  scene.add(cyanRimLight);

  const workcellSpot = new THREE.PointLight(0x0ea5e9, 2.1, 14);
  workcellSpot.position.set(0, 3.8, 0.8);
  scene.add(workcellSpot);

  // Materials (with X-Ray alternation support)
  const floorTex = createDarkEpoxyFloorTexture();
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    roughness: 0.42,
    metalness: 0.35,
  });

  const wallMat = new THREE.MeshStandardMaterial({
    color: 0x0d1a28,
    roughness: 0.72,
    metalness: 0.25,
  });
  const pilasterMat = new THREE.MeshStandardMaterial({
    color: 0x132436,
    roughness: 0.55,
    metalness: 0.4,
  });

  const shellMaterials: THREE.MeshStandardMaterial[] = [];

  const createShellMaterial = (params: THREE.MeshStandardMaterialParameters) => {
    const m = new THREE.MeshStandardMaterial(params);
    m.userData.normalColor = m.color.getHex();
    m.userData.normalOpacity = params.opacity ?? 1;
    m.userData.normalTransparent = params.transparent ?? false;
    shellMaterials.push(m);
    return m;
  };

  const carbonSteelMat = createShellMaterial({
    color: 0x334155,
    metalness: 0.82,
    roughness: 0.28,
  });
  const coatBlueMat = createShellMaterial({
    color: 0x0369a1,
    metalness: 0.5,
    roughness: 0.3,
  });
  const pumpBlueMat = createShellMaterial({
    color: 0x0284c7,
    metalness: 0.58,
    roughness: 0.24,
  });
  const motorDarkMat = createShellMaterial({
    color: 0x1e293b,
    metalness: 0.65,
    roughness: 0.36,
  });
  const cabinetBodyMat = createShellMaterial({
    color: 0x162231,
    metalness: 0.55,
    roughness: 0.4,
  });

  const stainlessMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    metalness: 0.9,
    roughness: 0.18,
  });
  const glassCutawayMat = new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.22,
    roughness: 0.08,
    metalness: 0.05,
    transmission: 0.45,
  });
  const waterGlowMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    emissive: 0x0284c7,
    emissiveIntensity: 0.85,
    transparent: true,
    opacity: 0.82,
    roughness: 0.12,
  });
  const impellerMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.45,
    metalness: 0.85,
    roughness: 0.22,
  });
  const copperBusbarMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xea580c,
    emissiveIntensity: 0.55,
    metalness: 0.9,
    roughness: 0.2,
  });
  const valveRingMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x16a34a,
    emissiveIntensity: 0.95,
    roughness: 0.25,
  });

  // Architectural Workcell Room
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(24, 18), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(18, 7.5, 0.3), wallMat);
  backWall.position.set(0, 3.75, -3.8);
  backWall.receiveShadow = true;
  scene.add(backWall);

  // Architectural wall ribs/pilasters (matching Kinematics Lab studio backdrop)
  for (let x = -7.5; x <= 7.5; x += 2.5) {
    const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.28, 7.5, 0.36), pilasterMat);
    pilaster.position.set(x, 3.75, -3.6);
    scene.add(pilaster);
  }

  // Overhead Linear Studio Light Bar
  const lightBarHousing = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 0.08, 0.18),
    new THREE.MeshBasicMaterial({ color: 0xe0f2fe })
  );
  lightBarHousing.position.set(0, 4.75, -0.5);
  scene.add(lightBarHousing);

  // Backlit Operational SCADA Wall Sign
  const wallSignTex = createBacklitWallSignTexture();
  const wallSign = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 2.5),
    new THREE.MeshBasicMaterial({ map: wallSignTex })
  );
  wallSign.position.set(0, 3.05, -3.55);
  scene.add(wallSign);

  // Concrete equipment pad
  const pad = new THREE.Mesh(
    new THREE.BoxGeometry(9.6, 0.18, 5.2),
    new THREE.MeshStandardMaterial({ color: 0x1a293a, roughness: 0.85, metalness: 0.1 })
  );
  pad.position.set(0, 0.09, -0.35);
  pad.receiveShadow = true;
  scene.add(pad);

  // 1. 3 Detailed 450 kW Split-Case Pump Bays (Umbulan / Booster Bank)
  const rotorImpellers: THREE.Object3D[] = [];
  const pumpBays: THREE.Group[] = [];
  const pumpXPositions = [-3.05, -1.85, -0.65];

  pumpXPositions.forEach((px, index) => {
    const bay = new THREE.Group();
    bay.position.set(px, 0.18, 0.1);

    const skid = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.14, 1.85), motorDarkMat);
    skid.position.y = 0.07;
    skid.castShadow = true;
    skid.receiveShadow = true;
    bay.add(skid);

    // Split-case volute pump casing
    const volute = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, 0.5, 24),
      pumpBlueMat
    );
    volute.position.set(0, 0.48, 0.42);
    volute.castShadow = true;
    bay.add(volute);

    // Internal Impeller (visible inside X-Ray mode!)
    const impellerGroup = new THREE.Group();
    impellerGroup.position.set(0, 0.48, 0.42);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.34, 16), impellerMat);
    impellerGroup.add(hub);
    for (let b = 0; b < 6; b++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.03), impellerMat);
      blade.rotation.y = (b / 6) * Math.PI;
      impellerGroup.add(blade);
    }
    bay.add(impellerGroup);
    rotorImpellers.push(impellerGroup);

    // 450 kW 380V Motor
    const motor = new THREE.Mesh(
      new THREE.CylinderGeometry(0.26, 0.26, 0.72, 22),
      index % 2 === 0 ? pumpBlueMat : motorDarkMat
    );
    motor.rotation.x = Math.PI / 2;
    motor.position.set(0, 0.46, -0.34);
    motor.castShadow = true;
    bay.add(motor);

    for (let f = -0.26; f <= 0.26; f += 0.085) {
      const fin = new THREE.Mesh(new THREE.CylinderGeometry(0.285, 0.285, 0.024, 22), stainlessMat);
      fin.rotation.x = Math.PI / 2;
      fin.position.set(0, 0.46, -0.34 + f);
      bay.add(fin);
    }

    // Coupling shaft
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.3), stainlessMat);
    shaft.position.set(0, 0.46, 0.12);
    bay.add(shaft);
    rotorImpellers.push(shaft);

    // Discharge riser + Motorized Valve
    const verticalPipe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.12, 0.48, 18),
      coatBlueMat
    );
    verticalPipe.position.set(0, 0.72, 0.42);
    bay.add(verticalPipe);

    const horizontalBranch = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.12, 0.92, 18),
      coatBlueMat
    );
    horizontalBranch.rotation.x = Math.PI / 2;
    horizontalBranch.position.set(0, 0.85, 0.82);
    horizontalBranch.castShadow = true;
    bay.add(horizontalBranch);

    const valveActuator = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 0.22), motorDarkMat);
    valveActuator.position.set(0, 1.12, 0.72);
    bay.add(valveActuator);

    const valveRing = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.025, 10, 20), valveRingMat);
    valveRing.position.set(0, 0.85, 0.72);
    bay.add(valveRing);

    scene.add(bay);
    pumpBays.push(bay);
  });

  // 2. Schneider Electric 3-Bay 1.000A MCC / VFD & Modicon PLC Rack
  const mccGroup = new THREE.Group();
  mccGroup.position.set(-0.35, 0.18, -1.85);
  scene.add(mccGroup);

  const mccBox = new THREE.Mesh(new THREE.BoxGeometry(3.15, 2.05, 0.72), cabinetBodyMat);
  mccBox.position.y = 1.025;
  mccBox.castShadow = true;
  mccBox.receiveShadow = true;
  mccGroup.add(mccBox);

  // Schneider green top header bar
  const schneiderTrim = new THREE.Mesh(
    new THREE.BoxGeometry(3.18, 0.09, 0.74),
    new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x16a34a,
      emissiveIntensity: 0.75,
    })
  );
  schneiderTrim.position.y = 2.02;
  mccGroup.add(schneiderTrim);

  // Internal 1.000A Copper Busbars (revealed cleanly in X-Ray mode!)
  for (let b = 0; b < 3; b++) {
    const busbar = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.07, 0.05), copperBusbarMat);
    busbar.position.set(0, 1.55 - b * 0.22, 0);
    mccGroup.add(busbar);
  }

  // Dynamic Live HMI Screen mounted on MCC Cabinet
  const scadaScreen = createDynamicScadaTexture();
  const hmiMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.75, 1.25),
    new THREE.MeshBasicMaterial({ map: scadaScreen.texture })
  );
  hmiMesh.position.set(0, 1.08, 0.366);
  mccGroup.add(hmiMesh);

  // 3. Carbon Steel Ø 1.800 mm Main Transmission Header (97 KM) + Bolted Flanges + Glass Cutaway
  const headerGroup = new THREE.Group();
  headerGroup.position.set(0.35, 0.96, 1.35);
  scene.add(headerGroup);

  const leftPipe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.38, 0.38, 2.4, 30),
    carbonSteelMat
  );
  leftPipe.rotation.z = Math.PI / 2;
  leftPipe.position.x = -2.45;
  leftPipe.castShadow = true;
  headerGroup.add(leftPipe);

  const rightPipe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.38, 0.38, 2.55, 30),
    coatBlueMat
  );
  rightPipe.rotation.z = Math.PI / 2;
  rightPipe.position.x = 2.52;
  rightPipe.castShadow = true;
  headerGroup.add(rightPipe);

  // Bolted flanges along header
  for (const fx of [-3.6, -1.32, 1.3, 3.72]) {
    const f = createBoltedFlange(0.38, stainlessMat, motorDarkMat, 12);
    f.position.x = fx;
    headerGroup.add(f);
  }

  // Cutaway glass section + full-length internal water core (full core glows under X-Ray!)
  const pipeCutaway = new THREE.Mesh(
    new THREE.CylinderGeometry(0.385, 0.385, 2.6, 32, 1, true),
    glassCutawayMat
  );
  pipeCutaway.rotation.z = Math.PI / 2;
  headerGroup.add(pipeCutaway);

  const waterCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.28, 7.6, 24),
    waterGlowMat
  );
  waterCore.rotation.z = Math.PI / 2;
  headerGroup.add(waterCore);

  for (const sx of [-2.9, -1.45, 1.45, 3.05]) {
    const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.62, 0.54), motorDarkMat);
    saddle.position.set(sx, -0.48, 0);
    saddle.castShadow = true;
    headerGroup.add(saddle);
  }

  // 4. Vertical Surge Tank (Anti-Water Hammer)
  const surgeGroup = new THREE.Group();
  surgeGroup.position.set(2.55, 0.18, -0.55);
  scene.add(surgeGroup);

  const surgeShell = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 2.15, 28), coatBlueMat);
  surgeShell.position.y = 1.45;
  surgeShell.castShadow = true;
  surgeGroup.add(surgeShell);

  const surgeTopDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.68, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2),
    coatBlueMat
  );
  surgeTopDome.position.y = 2.525;
  surgeGroup.add(surgeTopDome);

  const surgeBottomDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.68, 28, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
    carbonSteelMat
  );
  surgeBottomDome.position.y = 0.375;
  surgeGroup.add(surgeBottomDome);

  // Internal Surge Cushion Water Column (visible through sight glass & X-Ray mode!)
  const surgeInternalCushion = new THREE.Mesh(
    new THREE.CylinderGeometry(0.56, 0.56, 1.15, 24),
    waterGlowMat
  );
  surgeInternalCushion.position.y = 1.02;
  surgeGroup.add(surgeInternalCushion);

  const sightGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.065, 0.065, 1.45, 14),
    glassCutawayMat
  );
  sightGlass.position.set(-0.42, 1.45, 0.54);
  surgeGroup.add(sightGlass);

  const sightWater = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.045, 0.85, 12),
    waterGlowMat
  );
  sightWater.position.set(-0.42, 1.12, 0.54);
  surgeGroup.add(sightWater);

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.08, 0.82, 12), carbonSteelMat);
    leg.position.set(Math.cos(a) * 0.5, 0.41, Math.sin(a) * 0.5);
    leg.castShadow = true;
    surgeGroup.add(leg);
  }

  const surgeTiePipe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.18, 1.9, 18),
    carbonSteelMat
  );
  surgeTiePipe.rotation.x = Math.PI / 2;
  surgeTiePipe.position.set(0, 0.78, 0.95);
  surgeTiePipe.castShadow = true;
  surgeGroup.add(surgeTiePipe);

  // 5. High-Velocity Flow Particles inside Transmission Pipe
  const particleCount = mode === 'full-3d' ? 140 : 65;
  const pPos = new Float32Array(particleCount * 3);
  const pSpeed = new Float32Array(particleCount);
  for (let i = 0; i < particleCount; i++) {
    pPos[i * 3] = (Math.random() - 0.5) * 7.2;
    pPos[i * 3 + 1] = (Math.random() - 0.5) * 0.42;
    pPos[i * 3 + 2] = (Math.random() - 0.5) * 0.42;
    pSpeed[i] = 1.0 + Math.random() * 1.1;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  const pMat = new THREE.PointsMaterial({
    color: 0xe0f2fe,
    size: mode === 'full-3d' ? 0.095 : 0.11,
    transparent: true,
    opacity: 0.95,
  });
  headerGroup.add(new THREE.Points(pGeo, pMat));

  // Tracked 3D Anchor Points for Projected HTML Hotspots
  const hotspotAnchors: Record<Exclude<CameraFocusTarget, 'overview'>, THREE.Vector3> = {
    pump: new THREE.Vector3(-1.85, 1.18, 0.25),
    mcc: new THREE.Vector3(-0.35, 2.28, -1.65),
    surge: new THREE.Vector3(2.55, 2.65, -0.55),
    pipe: new THREE.Vector3(0.35, 1.5, 1.35),
    valve: new THREE.Vector3(-0.65, 1.45, 0.85),
  };

  // Interactive Camera Tween + Animation State
  let desiredPose: FocusPose | null = null;
  let followCamera = true;
  let activeSpeedMultiplier = 1.0;
  let surgeCushionFactor = 0.15;
  let isVisible = true;
  let isTabHidden = typeof document !== 'undefined' && document.hidden;
  let rafId: number | null = null;
  let firstFrameSent = false;
  const projVec = new THREE.Vector3();

  const updateSize = () => {
    const parent = canvas.parentElement;
    if (!parent) return;
    const width = Math.max(280, parent.clientWidth);
    const height = Math.max(240, parent.clientHeight);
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

  // Stop camera auto-tween as soon as user grabs OrbitControls manually
  controls.addEventListener('start', () => {
    desiredPose = null;
  });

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

    // Spin pump couplings & internal X-Ray impellers
    for (const rotor of rotorImpellers) {
      rotor.rotation.y += dt * 7.5 * activeSpeedMultiplier;
    }

    // Surge tank hydraulic cushion animation tied to pressure damping state
    const surgeOsc = Math.sin(elapsed * (2.5 + surgeCushionFactor * 3.0)) * (0.06 + surgeCushionFactor * 0.22);
    surgeInternalCushion.scale.y = 0.72 + surgeCushionFactor * 0.55 + surgeOsc;
    surgeInternalCushion.position.y = 0.55 + surgeInternalCushion.scale.y * 0.48;
    sightWater.scale.y = surgeInternalCushion.scale.y;
    sightWater.position.y = 0.75 + sightWater.scale.y * 0.36;

    // Animate water particles through carbon steel pipe
    const posAttr = pGeo.getAttribute('position') as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    for (let i = 0; i < particleCount; i++) {
      arr[i * 3] += dt * pSpeed[i] * 1.8 * activeSpeedMultiplier;
      if (arr[i * 3] > 3.6) arr[i * 3] = -3.6;
    }
    posAttr.needsUpdate = true;

    // Smoothly glide camera to desired preset/demo target when active
    if (desiredPose && followCamera) {
      const lerpAlpha = Math.min(1, dt * 4.2);
      camera.position.lerp(desiredPose.position, lerpAlpha);
      controls.target.lerp(desiredPose.target, lerpAlpha);
      if (camera.position.distanceTo(desiredPose.position) < 0.04) {
        desiredPose = null;
      }
    }

    controls.update();
    renderer.render(scene, camera);

    if (onHotspotsUpdate) {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      const payload: HotspotUpdatePayload[] = (
        Object.keys(hotspotAnchors) as Exclude<CameraFocusTarget, 'overview'>[]
      ).map((id) => {
        projVec.copy(hotspotAnchors[id]).project(camera);
        const screen = projectWorldToScreen({
          ndcX: projVec.x,
          ndcY: projVec.y,
          ndcZ: projVec.z,
          width,
          height,
        });
        return { id, ...screen };
      });
      onHotspotsUpdate(payload);
    }

    if (!firstFrameSent) {
      firstFrameSent = true;
      onFirstFrame?.();
    }

    rafId = requestAnimationFrame(animate);
  }

  rafId = requestAnimationFrame(animate);

  return {
    setCameraFocus(focus: CameraFocusTarget, instant = false) {
      const pose = WORKCELL_FOCUS_POSES[focus];
      if (instant) {
        camera.position.copy(pose.position);
        controls.target.copy(pose.target);
        controls.update();
        desiredPose = null;
      } else {
        desiredPose = pose;
      }
    },
    setXRayMode(enabled: boolean) {
      for (const mat of shellMaterials) {
        if (enabled) {
          mat.wireframe = true;
          mat.transparent = true;
          mat.opacity = 0.18;
          mat.color.setHex(0x38bdf8);
        } else {
          mat.wireframe = false;
          mat.transparent = Boolean(mat.userData.normalTransparent);
          mat.opacity = Number(mat.userData.normalOpacity ?? 1);
          mat.color.setHex(Number(mat.userData.normalColor ?? 0x334155));
        }
        mat.needsUpdate = true;
      }
    },
    setFollowCamera(enabled: boolean) {
      followCamera = enabled;
    },
    syncOperationalState(params) {
      activeSpeedMultiplier = params.activeUnits > 0 ? Math.max(0.25, params.flowLps / 3500 + 0.2) : 0.05;
      surgeCushionFactor = Math.max(0.05, Math.min(1, params.surgeAbsorptionPercent / 100));
      valveRingMat.color.setHex(params.valveOpenPercent >= 60 ? 0x22c55e : 0xf59e0b);
      valveRingMat.emissive.setHex(params.valveOpenPercent >= 60 ? 0x16a34a : 0xd97706);

      pumpBays.forEach((bay, idx) => {
        bay.visible = idx < Math.max(1, Math.min(3, params.activeUnits));
      });

      scadaScreen.redraw(params);
    },
    dispose() {
      if (rafId !== null) cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
      controls.dispose();
      wallSignTex.dispose();
      floorTex.dispose();
      scadaScreen.texture.dispose();
      envTexture.dispose();
      pmrem.dispose();
      renderer.dispose();
    },
  };
}
