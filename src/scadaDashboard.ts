import type { StationId } from './data/metaSpecs';
import { buildRtuMatrix, calculateStationTelemetry } from './scadaSimulation';

export interface ScadaUiState {
  stationId: StationId;
  activeUnits: number;
  frequencyHz: number;
  valveOpenPercent: number;
  progressKm: number;
}

/**
 * Wires the interactive Schneider Electric PLC & SCADA control panel,
 * switching cleanly between Stasiun Pompa Utama Umbulan (9x 500 L/s)
 * and Stasiun Booster (5x 250 L/s), and syncing 18 RTU Rumah Meter nodes.
 */
export function initScadaDashboard(): void {
  const section = document.getElementById('sistem-scada');
  if (!section) return;

  const state: ScadaUiState = {
    stationId: 'umbulan',
    activeUnits: 8,
    frequencyHz: 50,
    valveOpenPercent: 100,
    progressKm: 0,
  };

  const btnUmbulan = document.getElementById('btn-station-umbulan');
  const btnBooster = document.getElementById('btn-station-booster');
  const unitsRange = document.getElementById('scada-units-range') as HTMLInputElement | null;
  const hzRange = document.getElementById('scada-hz-range') as HTMLInputElement | null;
  const valveRange = document.getElementById('scada-valve-range') as HTMLInputElement | null;

  function renderTelemetry(): void {
    const t = calculateStationTelemetry({
      stationId: state.stationId,
      activeUnits: state.activeUnits,
      frequencyHz: state.frequencyHz,
      valveOpenPercent: state.valveOpenPercent,
    });

    const setText = (id: string, value: string) => {
      const el = document.getElementById(id);
      if (el) el.textContent = value;
    };

    setText('scada-station-title', t.stationName);
    setText('scada-units-label', `${t.activeUnits} Duty / ${t.standbyUnits} Standby (Total ${t.totalUnits} Unit)`);
    setText('scada-flow', `${t.flowLps.toLocaleString('id-ID')} L/s`);
    setText('scada-pressure', `${t.pressureBar.toFixed(1)} bar`);
    setText('scada-current', `${t.currentPerPanelA} A`);
    setText('scada-panel-sub', `Panel MCC ${t.panelRatingA} A • ${t.voltageV} V • ${t.powerPerUnitKw} kW/unit`);
    setText('scada-hz-label', `${t.frequencyHz.toFixed(1)} Hz`);
    setText('scada-valve-label', `${t.valveOpenPercent}%`);
    setText('scada-vfd-status', `${t.vfdState} • Valve ${t.valveOpenPercent}%`);
    setText('scada-surge-status', t.surgeTankDampingStatus);
    setText('scada-ph', t.waterQuality.ph.toFixed(2));
    setText('scada-ntu', `${t.waterQuality.turbidityNtu.toFixed(2)} NTU`);
    setText('scada-tds', `${t.waterQuality.tdsPpm} ppm`);

    // Sync Hero quick telemetry pill if present
    setText('hero-3d-flow-badge', `${t.flowLps.toLocaleString('id-ID')} L/s • ${t.pressureBar.toFixed(1)} bar`);

    // Render 18 RTU Rumah Meter connectivity grid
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

    if (btnUmbulan) {
      btnUmbulan.className = stationId === 'umbulan' ? activeBtnClass : inactiveBtnClass;
    }
    if (btnBooster) {
      btnBooster.className = stationId === 'booster' ? activeBtnClass : inactiveBtnClass;
    }

    renderTelemetry();
  }

  btnUmbulan?.addEventListener('click', () => selectStation('umbulan'));
  btnBooster?.addEventListener('click', () => selectStation('booster'));

  unitsRange?.addEventListener('input', () => {
    state.activeUnits = Number(unitsRange.value);
    renderTelemetry();
  });

  hzRange?.addEventListener('input', () => {
    state.frequencyHz = Number(hzRange.value);
    renderTelemetry();
  });

  valveRange?.addEventListener('input', () => {
    state.valveOpenPercent = Number(valveRange.value);
    renderTelemetry();
  });

  window.addEventListener('umbulan:pipeline-progress', (ev) => {
    const detail = (ev as CustomEvent<{ km?: number }>).detail;
    if (detail && typeof detail.km === 'number') {
      state.progressKm = detail.km;
      renderTelemetry();
    }
  });

  selectStation('umbulan');
}
