import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  resolveRenderPixelRatio,
  selectQualityBudget,
  type QualityBudget,
} from '../core/qualityProfile';
import {
  INSPECTION_NODES,
  OPERATIONAL_STAGES,
  OVERVIEW_CAMERA,
  type StageId,
} from '../domain/umbulanSystemData';
import type { SystemHydraulicSnapshot } from '../simulation/hydraulicEngine';
import { createFluidFlowSystem } from './fluidFlowSystem';
import { buildArchitecturalEnvironment } from './architecturalEnvironment';
import { createIndustrialMaterialLibrary } from './materials';
import { BoltInstanceCollector } from './mechanicalPrimitives';
import { buildZoneHilir } from './zones/buildZoneHilir';
import { buildZoneHulu } from './zones/buildZoneHulu';
import { buildZonePengolahan } from './zones/buildZonePengolahan';
import { buildZoneTransmisi } from './zones/buildZoneTransmisi';

export interface ProjectedPin {
  readonly nodeId: string;
  readonly code: string;
  readonly stageId: StageId;
  readonly x: number;
  readonly y: number;
  readonly visible: boolean;
  readonly distanceToCamera: number;
}

export interface WorldControllerCallbacks {
  onSelectNode?: (nodeId: string) => void;
  onHoverNode?: (nodeId: string | null) => void;
  onPinsProjected?: (pins: readonly ProjectedPin[]) => void;
  onTourStateChange?: (running: boolean) => void;
  onStatsSample?: (stats: { fps: number; drawCalls: number; triangles: number; tier: string }) => void;
}

export interface UmbulanWorldController {
  readonly budget: QualityBudget;
  flyToOverview: () => void;
  flyToStage: (stageId: StageId) => void;
  flyToNode: (nodeId: string) => void;
  setCutawayMode: (enabled: boolean) => void;
  setFlowVisible: (visible: boolean) => void;
  setGuidedTour: (enabled: boolean) => void;
  syncHydraulicSnapshot: (snapshot: SystemHydraulicSnapshot) => void;
  dispose: () => void;
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/**
 * Pure projection helper testable without WebGL context.
 */
export function projectNdcToViewport(
  ndcX: number,
  ndcY: number,
  ndcZ: number,
  width: number,
  height: number
): { x: number; y: number; visible: boolean } {
  if (ndcZ < -1 || ndcZ > 1 || width <= 0 || height <= 0) {
    return { x: 0, y: 0, visible: false };
  }
  const x = Math.round((ndcX * 0.5 + 0.5) * width);
  const y = Math.round((-ndcY * 0.5 + 0.5) * height);
  const visible = x >= -24 && x <= width + 24 && y >= -24 && y <= height + 24;
  return { x, y, visible };
}

/**
 * Initializes the full Hulu-to-Hilir 3D Three.js Digital Twin world.
 */
export function createUmbulanWorldController(
  canvas: HTMLCanvasElement,
  initialSnapshot: SystemHydraulicSnapshot,
  callbacks: WorldControllerCallbacks = {}
): UmbulanWorldController {
  const budget = selectQualityBudget();
  let currentSnapshot = initialSnapshot;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: budget.tier !== 'low',
    powerPreference: 'high-performance',
    alpha: false,
  });
  renderer.setPixelRatio(resolveRenderPixelRatio(budget));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  renderer.shadowMap.enabled = budget.enableShadows;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xeef3f9);
  scene.fog = new THREE.FogExp2(0xedf2f8, 0.0028);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.62;

  const camera = new THREE.PerspectiveCamera(43, 1, 0.25, 280);
  camera.position.set(...OVERVIEW_CAMERA.position);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.065;
  controls.maxPolarAngle = Math.PI * 0.485;
  controls.minDistance = 2.4;
  controls.maxDistance = 88.0;
  controls.target.set(...OVERVIEW_CAMERA.target);
  controls.update();

  // Natural Daylight Architectural Studio Lighting
  const hemiLight = new THREE.HemisphereLight(0xffffff, 0xcbd5e1, 1.15);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfffcf5, 1.85);
  sunLight.position.set(22, 38, 26);
  if (budget.enableShadows) {
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(budget.shadowMapSize, budget.shadowMapSize);
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 110;
    sunLight.shadow.camera.left = -48;
    sunLight.shadow.camera.right = 48;
    sunLight.shadow.camera.top = 24;
    sunLight.shadow.camera.bottom = -24;
    sunLight.shadow.bias = -0.0005;
  }
  scene.add(sunLight);

  const rimLight = new THREE.DirectionalLight(0xdbeafe, 0.65);
  rimLight.position.set(-28, 18, -22);
  scene.add(rimLight);

  // Materials & Batched Fasteners
  const mats = createIndustrialMaterialLibrary();
  const bolts = new BoltInstanceCollector();

  // Rich White-Themed Architectural Maquette Environment (Sky Dome, Plinth, Topographic Contours, River & Urban Context)
  const archEnv = buildArchitecturalEnvironment(mats, budget);
  scene.add(archEnv.group);

  // Build All 4 Connected Operational Zones
  const zoneHulu = buildZoneHulu(mats, budget, bolts);
  const zonePengolahan = buildZonePengolahan(mats, budget, bolts);
  const zoneTransmisi = buildZoneTransmisi(mats, budget, bolts);
  const zoneHilir = buildZoneHilir(mats, budget, bolts);

  scene.add(zoneHulu.group, zonePengolahan.group, zoneTransmisi.group, zoneHilir.group);

  // Add Single Batched InstancedMesh for all Hex Flange & Tank Bolts
  const instancedBoltsMesh = bolts.buildInstancedMesh(mats.boltChromateSteel);
  scene.add(instancedBoltsMesh);

  // End-to-End Instanced 3D Fluid Streamlines
  const fluidSystem = createFluidFlowSystem(budget);
  scene.add(fluidSystem.group);

  // Active Selection Beacon Ring (Crisp Architectural Navy Datum)
  const selectionRingMat = new THREE.MeshBasicMaterial({
    color: 0x0f4c81,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
  });
  const selectionBeacon = new THREE.Mesh(
    new THREE.RingGeometry(1.15, 1.32, 36),
    selectionRingMat
  );
  selectionBeacon.rotation.x = -Math.PI / 2;
  selectionBeacon.visible = false;
  scene.add(selectionBeacon);

  // Raycasting setup
  const allPickTargets: THREE.Object3D[] = [
    ...zoneHulu.pickTargets,
    ...zonePengolahan.pickTargets,
    ...zoneTransmisi.pickTargets,
    ...zoneHilir.pickTargets,
  ];
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();
  let pointerDownPos = { x: 0, y: 0 };
  let hoveredNodeId: string | null = null;
  let activeNodeId: string | null = null;

  // Smooth Camera Flight State
  let camTransition: {
    startPos: THREE.Vector3;
    startTarget: THREE.Vector3;
    endPos: THREE.Vector3;
    endTarget: THREE.Vector3;
    progress: number;
    durationSec: number;
  } | null = null;

  function startCameraFlight(
    pos: readonly [number, number, number],
    target: readonly [number, number, number],
    durationSec = 1.15
  ): void {
    camTransition = {
      startPos: camera.position.clone(),
      startTarget: controls.target.clone(),
      endPos: new THREE.Vector3(pos[0], pos[1], pos[2]),
      endTarget: new THREE.Vector3(target[0], target[1], target[2]),
      progress: 0,
      durationSec,
    };
  }

  // Cancel scripted camera flight if user manually drags/wheels OrbitControls
  const onUserControlStart = () => {
    camTransition = null;
    if (guidedTourActive) {
      setGuidedTour(false);
    }
  };
  controls.addEventListener('start', onUserControlStart);

  // Guided Hulu -> Hilir Tour State
  let guidedTourActive = false;
  let guidedTourTimer = 0;
  let guidedTourIndex = 0;
  const TOUR_STEP_SECONDS = 5.2;

  function setGuidedTour(enabled: boolean): void {
    if (guidedTourActive === enabled) return;
    guidedTourActive = enabled;
    callbacks.onTourStateChange?.(guidedTourActive);
    if (guidedTourActive) {
      const currentIdx = INSPECTION_NODES.findIndex((n) => n.id === activeNodeId);
      guidedTourIndex = currentIdx >= 0 ? currentIdx : 0;
      guidedTourTimer = 0;
      const node = INSPECTION_NODES[guidedTourIndex]!;
      flyToNode(node.id, true);
    }
  }

  function flyToOverview(): void {
    if (guidedTourActive) setGuidedTour(false);
    activeNodeId = null;
    selectionBeacon.visible = false;
    startCameraFlight(OVERVIEW_CAMERA.position, OVERVIEW_CAMERA.target, 1.3);
  }

  function flyToStage(stageId: StageId): void {
    if (guidedTourActive) setGuidedTour(false);
    const stage = OPERATIONAL_STAGES.find((s) => s.id === stageId);
    if (!stage) return;
    startCameraFlight(stage.cameraPosition, stage.cameraTarget, 1.15);
  }

  function flyToNode(nodeId: string, keepTour = false): void {
    if (!keepTour && guidedTourActive) {
      setGuidedTour(false);
    }
    const node = INSPECTION_NODES.find((n) => n.id === nodeId);
    if (!node) return;
    activeNodeId = node.id;
    selectionBeacon.position.set(
      node.worldPosition[0],
      Math.max(0.45, node.worldPosition[1] - 0.9),
      node.worldPosition[2]
    );
    selectionBeacon.visible = true;
    startCameraFlight(node.cameraPosition, node.cameraTarget, 1.05);
    callbacks.onSelectNode?.(node.id);
  }

  // Pointer Picking Handlers
  function resolvePickedNodeId(clientX: number, clientY: number): string | null {
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObjects(allPickTargets, true);
    for (const hit of hits) {
      const nid = hit.object.userData?.nodeId as string | undefined;
      if (nid) return nid;
    }
    return null;
  }

  const onPointerDown = (ev: PointerEvent) => {
    pointerDownPos = { x: ev.clientX, y: ev.clientY };
  };

  const onPointerUp = (ev: PointerEvent) => {
    const dx = ev.clientX - pointerDownPos.x;
    const dy = ev.clientY - pointerDownPos.y;
    if (Math.hypot(dx, dy) > 6) return; // Ignore orbit drag
    const picked = resolvePickedNodeId(ev.clientX, ev.clientY);
    if (picked) {
      flyToNode(picked);
    }
  };

  const onPointerMove = (ev: PointerEvent) => {
    const picked = resolvePickedNodeId(ev.clientX, ev.clientY);
    if (picked !== hoveredNodeId) {
      hoveredNodeId = picked;
      canvas.style.cursor = picked ? 'pointer' : 'grab';
      callbacks.onHoverNode?.(picked);
    }
  };

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointermove', onPointerMove);

  // Viewport Resize Handling
  let viewportWidth = 1;
  let viewportHeight = 1;
  const syncViewportSize = () => {
    const parent = canvas.parentElement;
    const w = parent ? parent.clientWidth : window.innerWidth;
    const h = parent ? parent.clientHeight : window.innerHeight;
    if (w <= 0 || h <= 0) return;
    viewportWidth = w;
    viewportHeight = h;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  };
  syncViewportSize();

  const resizeObs =
    typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(() => syncViewportSize())
      : null;
  if (resizeObs && canvas.parentElement) {
    resizeObs.observe(canvas.parentElement);
  }
  window.addEventListener('resize', syncViewportSize);

  // Render Loop & Performance Sampler
  const clock = new THREE.Clock();
  const projVec = new THREE.Vector3();
  let rafId = 0;
  let disposed = false;
  let frameAccumulator = 0;
  let timeAccumulator = 0;

  function animate(): void {
    if (disposed) return;
    rafId = requestAnimationFrame(animate);

    if (document.hidden) return;

    const dt = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.elapsedTime;

    // Guided Tour progression
    if (guidedTourActive) {
      guidedTourTimer += dt;
      if (guidedTourTimer >= TOUR_STEP_SECONDS) {
        guidedTourTimer = 0;
        guidedTourIndex = (guidedTourIndex + 1) % INSPECTION_NODES.length;
        const nextNode = INSPECTION_NODES[guidedTourIndex]!;
        flyToNode(nextNode.id, true);
      }
    }

    // Smooth camera interpolation
    if (camTransition) {
      camTransition.progress = Math.min(
        1,
        camTransition.progress + dt / camTransition.durationSec
      );
      const k = easeInOutCubic(camTransition.progress);
      camera.position.lerpVectors(camTransition.startPos, camTransition.endPos, k);
      controls.target.lerpVectors(camTransition.startTarget, camTransition.endTarget, k);
      if (camTransition.progress >= 1) {
        camTransition = null;
      }
    }

    controls.update();

    // Clamp camera above ground floor
    if (camera.position.y < 1.05) {
      camera.position.y = 1.05;
    }

    // Animate Selection Beacon Ring
    if (selectionBeacon.visible) {
      const pulse = 1.0 + Math.sin(elapsed * 4.2) * 0.12;
      selectionBeacon.scale.setScalar(pulse);
    }

    // Update 4 Operational Zones & Fluid Flow Streamlines
    zoneHulu.update(elapsed, currentSnapshot);
    zonePengolahan.update(dt, elapsed, currentSnapshot);
    zoneTransmisi.update(dt, elapsed, currentSnapshot);
    zoneHilir.update(elapsed, currentSnapshot);
    fluidSystem.update(dt, elapsed, currentSnapshot);

    // Update LOD levels explicitly against current camera position
    scene.traverse((obj) => {
      if (obj instanceof THREE.LOD) {
        obj.update(camera);
      }
    });

    renderer.render(scene, camera);

    // Project 15 3D Inspection Pins to 2D Screen Overlay
    if (callbacks.onPinsProjected) {
      const pins: ProjectedPin[] = INSPECTION_NODES.map((node) => {
        projVec.set(
          node.worldPosition[0],
          node.worldPosition[1] + 1.15,
          node.worldPosition[2]
        );
        const distanceToCamera = projVec.distanceTo(camera.position);
        projVec.project(camera);
        const screen = projectNdcToViewport(
          projVec.x,
          projVec.y,
          projVec.z,
          viewportWidth,
          viewportHeight
        );
        return {
          nodeId: node.id,
          code: node.code,
          stageId: node.stageId,
          x: screen.x,
          y: screen.y,
          visible: screen.visible,
          distanceToCamera,
        };
      });
      callbacks.onPinsProjected(pins);
    }

    // Periodic FPS & WebGL render telemetry sample (every ~0.8s)
    frameAccumulator++;
    timeAccumulator += dt;
    if (timeAccumulator >= 0.8) {
      const fps = Math.round(frameAccumulator / timeAccumulator);
      callbacks.onStatsSample?.({
        fps,
        drawCalls: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
        tier: budget.tier.toUpperCase(),
      });
      frameAccumulator = 0;
      timeAccumulator = 0;
    }
  }

  rafId = requestAnimationFrame(animate);

  return {
    budget,
    flyToOverview,
    flyToStage,
    flyToNode: (id: string) => flyToNode(id, false),
    setCutawayMode: (enabled: boolean) => mats.setCutawayMode(enabled),
    setFlowVisible: (visible: boolean) => fluidSystem.setVisible(visible),
    setGuidedTour,
    syncHydraulicSnapshot: (snapshot: SystemHydraulicSnapshot) => {
      currentSnapshot = snapshot;
    },
    dispose: () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      controls.removeEventListener('start', onUserControlStart);
      controls.dispose();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', syncViewportSize);
      resizeObs?.disconnect();
      fluidSystem.dispose();
      instancedBoltsMesh.geometry.dispose();
      selectionBeacon.geometry.dispose();
      selectionRingMat.dispose();
      archEnv.dispose();
      mats.dispose();
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
    },
  };
}
