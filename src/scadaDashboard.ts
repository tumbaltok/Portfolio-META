import type { StationId } from './data/metaSpecs';
import {
  DEMO_SCENARIOS,
  evaluateDemoFrame,
  type CameraFocusTarget,
  type DemoId,
} from './operationalDemos';
import type { CapabilityDecision } from './performance';
import { buildRtuMatrix } from './scadaSimulation';
import type { HotspotUpdatePayload, Workcell3DController } from './workcell3d';

export interface ScadaUiState {
  stationId: StationId;
  activeUnits: number;
  frequencyHz: number;
  valveOpenPercent: number;
  progressKm: number;
  demoId: DemoId;
  demoProgress: number;
  isPlaying: boolean;
  speedFactor: number;
  xrayEnabled: boolean;
  followCamera: boolean;
}

/**
 * Wires the Kinematics-Lab-style Operational Digital Twin Lab (`#sistem-scada`),
 * uniting Schneider Electric PLC/SCADA telemetry, 4 interactive operational demos,
 * X-Ray view, 3D component hotspots, 18-node RTU matrix, and 2D fallback mode.
 */
export function initScadaDashboard(capability?: CapabilityDecision): void {
  const section = document.getElementById('sistem-scada');
  if (!section) return;

  const isFallback = capability?.mode === '2d-fallback';

  const state: ScadaUiState = {
    stationId: 'umbulan',
    activeUnits: 8,
    frequencyHz: 50,
    valveOpenPercent: 100,
    progressKm: 0,
    demoId: 'free',
    demoProgress: 0,
    isPlaying: false,
    speedFactor: 1.0,
    xrayEnabled: false,
    followCamera: true,
  };

  const btnUmbulan = document.getElementById('btn-station-umbulan');
  const btnBooster = document.getElementById('btn-station-booster');
  const unitsRange = document.getElementById('scada-units-range') as HTMLInputElement | null;
  const hzRange = document.getElementById('scada-hz-range') as HTMLInputElement | null;
  const valveRange = document.getElementById('scada-valve-range') as HTMLInputElement | null;

  const workcellCanvas = document.getElementById('workcell-3d-canvas') as HTMLCanvasElement | null;
  const workcellFallback = document.getElementById('workcell-2d-fallback');
  const hotspotsLayer = document.getElementById('workcell-hotspots');
  const xrayBtn = document.getElementById('btn-xray-toggle');
  const reframeBtn = document.getElementById('btn-workcell-reframe');
  const playBtn = document.getElementById('btn-demo-play');
  const timelineInput = document.getElementById('demo-timeline') as HTMLInputElement | null;
  const speedSelect = document.getElementById('demo-speed-select') as HTMLSelectElement | null;
  const followToggleBtn = document.getElementById('btn-follow-camera');

  let workcell3D: Workcell3DController | null = null;
  let playbackRaf: number | null = null;
  let lastTickTime = 0;
  let lastCameraFocus: CameraFocusTarget = 'overview';

  function setText(id: string, value: string): void {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
  }

  function updateHotspotPositions(points: HotspotUpdatePayload[]): void {
    if (!hotspotsLayer) return;
    for (const pt of points) {
      const pin = hotspotsLayer.querySelector<HTMLElement>(`[data-hotspot-id="${pt.id}"]`);
      if (!pin) continue;
      if (!pt.visible) {
        pin.classList.add('opacity-0', 'pointer-events-none');
        continue;
      }
      pin.classList.remove('opacity-0', 'pointer-events-none');
      pin.style.transform = `translate3d(${pt.x}px, ${pt.y}px, 0) translate(-50%, -50%)`;
    }
  }

  function renderTelemetry(): void {
    const frame = evaluateDemoFrame(state.demoId, state.demoProgress, state.stationId, {
      activeUnits: state.activeUnits,
      frequencyHz: state.frequencyHz,
      valveOpenPercent: state.valveOpenPercent,
    });
    const t = frame.telemetry;

    if (state.demoId !== 'free') {
      state.activeUnits = frame.activeUnits;
      state.frequencyHz = frame.frequencyHz;
      state.valveOpenPercent = frame.valveOpenPercent;
      if (unitsRange) unitsRange.value = String(frame.activeUnits);
      if (hzRange) hzRange.value = String(frame.frequencyHz);
      if (valveRange) valveRange.value = String(frame.valveOpenPercent);
    }

    setText('scada-station-title', t.stationName);
    setText(
      'scada-units-label',
      `${t.activeUnits} Duty / ${t.standbyUnits} Standby (Total ${t.totalUnits} Unit)`
    );
    setText('scada-flow', `${t.flowLps.toLocaleString('id-ID')} L/s`);
    setText('scada-pressure', `${t.pressureBar.toFixed(1)} bar`);
    setText('scada-current', `${t.currentPerPanelA} A`);
    setText(
      'scada-panel-sub',
      `Panel MCC ${t.panelRatingA} A • ${t.voltageV} V • ${t.powerPerUnitKw} kW/unit`
    );
    setText('scada-hz-label', `${t.frequencyHz.toFixed(1)} Hz`);
    setText('scada-valve-label', `${t.valveOpenPercent}%`);
    setText('scada-vfd-status', `${t.vfdState} • Valve ${t.valveOpenPercent}%`);
    setText('scada-surge-status', t.surgeTankDampingStatus);
    setText('scada-ph', t.waterQuality.ph.toFixed(2));
    setText('scada-ntu', `${t.waterQuality.turbidityNtu.toFixed(2)} NTU`);
    setText('scada-tds', `${t.waterQuality.tdsPpm} ppm`);
    setText('workcell-live-status', frame.statusMessage);
    setText(
      'workcell-spec-badge',
      `${t.stationId === 'umbulan' ? '9×500 L/s' : '5×250 L/s'} • 380V 450kW • 1000A`
    );
    setText('hero-3d-flow-badge', `${t.flowLps.toLocaleString('id-ID')} L/s • ${t.pressureBar.toFixed(1)} bar`);

    // Update timeline readout & scrubber
    const activeScenario = DEMO_SCENARIOS.find((d) => d.id === state.demoId);
    const totalSec = activeScenario?.durationSec ?? 0;
    const elapsedSec = Math.round(totalSec * state.demoProgress);
    const fmt = (s: number) => `00:${String(s).padStart(2, '0')}`;
    setText('demo-time-label', `${fmt(elapsedSec)} / ${fmt(totalSec)}`);
    if (timelineInput) {
      timelineInput.value = String(Math.round(state.demoProgress * 100));
    }

    // Sync Three.js 3D Workcell & auto camera tracking during animated scenarios
    if (workcell3D) {
      workcell3D.syncOperationalState({
        stationId: t.stationId,
        activeUnits: t.activeUnits,
        frequencyHz: t.frequencyHz,
        valveOpenPercent: t.valveOpenPercent,
        flowLps: t.flowLps,
        pressureBar: t.pressureBar,
        currentPerPanelA: t.currentPerPanelA,
        surgeAbsorptionPercent: frame.surgeAbsorptionPercent,
      });

      if (state.demoId !== 'free' && state.followCamera && frame.cameraTargetFocus !== lastCameraFocus) {
        lastCameraFocus = frame.cameraTargetFocus;
        workcell3D.setCameraFocus(frame.cameraTargetFocus);
      }
    }

    // Render 18 RTU Rumah Meter matrix
    const rtuGrid = document.getElementById('scada-rtu-grid');
    if (rtuGrid) {
      const nodes = buildRtuMatrix(state.progressKm);
      rtuGrid.innerHTML = nodes
        .map((node) => {
          const activeClasses = node.flowReached
            ? 'border-sky-400/70 bg-sky-500/15 text-sky-100'
            : 'border-slate-700/80 bg-slate-900/70 text-slate-300';
          const dotColor = node.flowReached ? 'bg-emerald-400' : 'bg-sky-400';
          return `
            <button type="button"
              onclick="window.focusStation && window.focusStation(${node.index})"
              class="text-left rounded-xl border p-2.5 transition hover:border-sky-400 cursor-pointer ${activeClasses}">
              <div class="flex items-center justify-between gap-1">
                <span class="font-mono text-[10px] font-bold">${node.code}</span>
                <span class="inline-flex items-center gap-1 text-[9px] font-bold text-emerald-300">
                  <span class="w-1.5 h-1.5 rounded-full ${dotColor}"></span>
                  ${node.rtuStatus}
                </span>
              </div>
              <div class="text-[11px] font-semibold truncate mt-1">${node.name.replace(/^RM \d+ - /, '')}</div>
              <div class="flex items-center justify-between text-[10px] text-slate-400 font-mono mt-1">
                <span>${node.livePressureBar} bar</span>
                <span>Ø${node.diameterMm}</span>
              </div>
            </button>
          `;
        })
        .join('');
    }

    window.dispatchEvent(
      new CustomEvent('umbulan:scada-update', {
        detail: {
          stationId: t.stationId,
          intensity: Math.max(0.35, t.flowLps / 3500 + 0.25),
        },
      })
    );
  }

  function stopDemoPlayback(): void {
    state.isPlaying = false;
    if (playbackRaf !== null) {
      cancelAnimationFrame(playbackRaf);
      playbackRaf = null;
    }
    const playIcon = document.getElementById('demo-play-icon');
    if (playIcon) playIcon.className = 'fa-solid fa-play text-xs';
  }

  function startDemoPlayback(): void {
    if (state.demoId === 'free') {
      selectDemo('startup');
      return;
    }
    state.isPlaying = true;
    if (state.demoProgress >= 0.99) {
      state.demoProgress = 0;
    }
    const playIcon = document.getElementById('demo-play-icon');
    if (playIcon) playIcon.className = 'fa-solid fa-pause text-xs';

    lastTickTime = performance.now();
    const step = (now: number) => {
      if (!state.isPlaying) return;
      const dt = Math.min(0.05, (now - lastTickTime) / 1000);
      lastTickTime = now;

      const scenario = DEMO_SCENARIOS.find((d) => d.id === state.demoId);
      const duration = Math.max(4, scenario?.durationSec ?? 10);
      state.demoProgress = Math.min(1, state.demoProgress + (dt * state.speedFactor) / duration);
      renderTelemetry();

      if (state.demoProgress >= 1) {
        stopDemoPlayback();
        return;
      }
      playbackRaf = requestAnimationFrame(step);
    };
    playbackRaf = requestAnimationFrame(step);
  }

  function selectDemo(demoId: DemoId): void {
    stopDemoPlayback();
    state.demoId = demoId;
    state.demoProgress = 0;
    lastCameraFocus = 'overview';

    document.querySelectorAll<HTMLElement>('[data-demo-id]').forEach((btn) => {
      const active = btn.getAttribute('data-demo-id') === demoId;
      btn.className = active
        ? 'w-full text-left px-3 py-2.5 rounded-xl border border-sky-400/70 bg-sky-500/15 text-white transition cursor-pointer'
        : 'w-full text-left px-3 py-2.5 rounded-xl border border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700 hover:bg-slate-900/90 transition cursor-pointer';
    });

    if (demoId === 'free') {
      workcell3D?.setCameraFocus('overview');
      renderTelemetry();
    } else {
      renderTelemetry();
      startDemoPlayback();
    }
  }

  function selectStation(stationId: StationId): void {
    state.stationId = stationId;
    state.activeUnits = stationId === 'umbulan' ? 8 : 4;

    if (unitsRange) {
      unitsRange.max = stationId === 'umbulan' ? '9' : '5';
      unitsRange.value = String(state.activeUnits);
    }

    const activeBtnClass =
      'px-4 py-2 rounded-xl text-xs font-bold bg-sky-500 text-white shadow-md shadow-sky-500/25 border border-sky-400 transition cursor-pointer';
    const inactiveBtnClass =
      'px-4 py-2 rounded-xl text-xs font-bold bg-slate-800/80 text-slate-300 hover:text-white border border-slate-700 transition cursor-pointer';

    if (btnUmbulan) btnUmbulan.className = stationId === 'umbulan' ? activeBtnClass : inactiveBtnClass;
    if (btnBooster) btnBooster.className = stationId === 'booster' ? activeBtnClass : inactiveBtnClass;

    renderTelemetry();
  }

  btnUmbulan?.addEventListener('click', () => selectStation('umbulan'));
  btnBooster?.addEventListener('click', () => selectStation('booster'));

  unitsRange?.addEventListener('input', () => {
    if (state.demoId !== 'free') selectDemo('free');
    state.activeUnits = Number(unitsRange.value);
    renderTelemetry();
  });

  hzRange?.addEventListener('input', () => {
    if (state.demoId !== 'free') selectDemo('free');
    state.frequencyHz = Number(hzRange.value);
    renderTelemetry();
  });

  valveRange?.addEventListener('input', () => {
    if (state.demoId !== 'free') selectDemo('free');
    state.valveOpenPercent = Number(valveRange.value);
    renderTelemetry();
  });

  document.querySelectorAll<HTMLElement>('[data-demo-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = (btn.getAttribute('data-demo-id') || 'free') as DemoId;
      selectDemo(id);
    });
  });

  playBtn?.addEventListener('click', () => {
    if (state.isPlaying) stopDemoPlayback();
    else startDemoPlayback();
  });

  timelineInput?.addEventListener('input', () => {
    stopDemoPlayback();
    if (state.demoId === 'free') state.demoId = 'startup';
    state.demoProgress = Number(timelineInput.value) / 100;
    renderTelemetry();
  });

  speedSelect?.addEventListener('change', () => {
    state.speedFactor = Number(speedSelect.value) || 1.0;
  });

  followToggleBtn?.addEventListener('click', () => {
    state.followCamera = !state.followCamera;
    workcell3D?.setFollowCamera(state.followCamera);
    followToggleBtn.className = state.followCamera
      ? 'px-2.5 py-1 rounded-lg text-[10px] font-bold bg-sky-500/20 text-sky-300 border border-sky-400/40 transition cursor-pointer'
      : 'px-2.5 py-1 rounded-lg text-[10px] font-bold bg-slate-800 text-slate-400 border border-slate-700 transition cursor-pointer';
  });

  xrayBtn?.addEventListener('click', () => {
    state.xrayEnabled = !state.xrayEnabled;
    workcell3D?.setXRayMode(state.xrayEnabled);
    xrayBtn.className = state.xrayEnabled
      ? 'px-3 py-1.5 rounded-xl text-xs font-bold bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/30 border border-cyan-300 transition cursor-pointer flex items-center gap-1.5'
      : 'px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-800/90 text-slate-200 hover:border-cyan-400 border border-slate-700 transition cursor-pointer flex items-center gap-1.5';
  });

  reframeBtn?.addEventListener('click', () => {
    workcell3D?.setCameraFocus('overview');
  });

  document.querySelectorAll<HTMLElement>('[data-workcell-focus]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = (btn.getAttribute('data-workcell-focus') || 'overview') as CameraFocusTarget;
      workcell3D?.setCameraFocus(target);
    });
  });

  hotspotsLayer?.querySelectorAll<HTMLElement>('[data-hotspot-id]').forEach((pin) => {
    pin.addEventListener('click', () => {
      const target = (pin.getAttribute('data-hotspot-id') || 'overview') as CameraFocusTarget;
      workcell3D?.setCameraFocus(target);
    });
  });

  window.addEventListener('umbulan:pipeline-progress', (ev) => {
    const detail = (ev as CustomEvent<{ km?: number }>).detail;
    if (detail && typeof detail.km === 'number') {
      state.progressKm = detail.km;
      renderTelemetry();
    }
  });

  // Lazy-load Three.js Operational Workcell only when section enters viewport and device isn't 2D-fallback
  if (!isFallback && workcellCanvas) {
    let loaded = false;
    const loadWorkcell = async () => {
      if (loaded) return;
      loaded = true;
      try {
        const { initOperationalWorkcell } = await import('./workcell3d');
        const mode3d = capability?.mode === 'lite-3d' ? 'lite-3d' : 'full-3d';
        workcell3D = initOperationalWorkcell(workcellCanvas, {
          mode: mode3d,
          onFirstFrame: () => {
            workcellFallback?.classList.add('opacity-0', 'pointer-events-none');
            hotspotsLayer?.classList.remove('hidden');
            renderTelemetry();
          },
          onHotspotsUpdate: updateHotspotPositions,
        });
      } catch {
        workcellFallback?.classList.remove('opacity-0', 'pointer-events-none');
      }
    };

    if (typeof IntersectionObserver !== 'undefined') {
      const obs = new IntersectionObserver(
        (entries) => {
          if (entries[0]?.isIntersecting) {
            obs.disconnect();
            void loadWorkcell();
          }
        },
        { rootMargin: '250px 0px' }
      );
      obs.observe(section);
    } else {
      void loadWorkcell();
    }
  } else {
    workcellFallback?.classList.remove('opacity-0', 'pointer-events-none');
    xrayBtn?.classList.add('hidden');
  }

  selectStation('umbulan');
}
