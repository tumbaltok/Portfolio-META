import {
  COMPANY_PROFILE,
  INSPECTION_NODES,
  OPERATIONAL_STAGES,
  type InspectionNode,
  type StageId,
} from '../domain/umbulanSystemData';
import {
  computeHydraulicSnapshot,
  DEFAULT_CONTROLS,
  type OperationalScenarioId,
  type SimulationControls,
  type SystemHydraulicSnapshot,
} from '../simulation/hydraulicEngine';
import type {
  ProjectedPin,
  UmbulanWorldController,
} from '../world/umbulanWorldController';

export interface AppShellController {
  onNodeSelectedFrom3D: (nodeId: string) => void;
  onNodeHoveredFrom3D: (nodeId: string | null) => void;
  updateProjectedPins: (pins: readonly ProjectedPin[]) => void;
  onTourStateChanged: (running: boolean) => void;
  updatePerfStats: (stats: {
    fps: number;
    drawCalls: number;
    triangles: number;
    tier: string;
  }) => void;
  getControls: () => SimulationControls;
  getLatestSnapshot: () => SystemHydraulicSnapshot;
  dispose: () => void;
}

const STAGE_NAMES: Readonly<Record<StageId, string>> = {
  hulu: 'Hulu (Intake)',
  pengolahan: 'Pengolahan & Pompa',
  transmisi: 'Transmisi 97 KM',
  hilir: 'Hilir (Distribusi)',
};

/**
 * Mounts and manages the white architectural CAD HUD, hydraulic simulator controls,
 * 15-node technical datasheet inspector, projected 3D pins, and factual KPBU modals.
 */
export function initAppShell(
  getWorld: () => UmbulanWorldController | null
): AppShellController {
  const controlsState: SimulationControls = { ...DEFAULT_CONTROLS };
  let activeNodeId = INSPECTION_NODES[0]!.id;
  let activeViewMode: 'overview' | StageId = 'overview';
  let cutawayEnabled = false;
  let flowEnabled = true;
  let scenarioStartMs = performance.now();
  let latestSnapshot = computeHydraulicSnapshot(controlsState, 0);

  // Build Projected 3D Drafting Callout Pins
  const pinsOverlay = document.getElementById('pins-overlay');
  const pinElements = new Map<string, HTMLButtonElement>();
  if (pinsOverlay) {
    pinsOverlay.innerHTML = '';
    for (const node of INSPECTION_NODES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pin-marker';
      btn.dataset.stage = node.stageId;
      btn.dataset.nodePin = node.id;
      btn.innerHTML = `<span class="pin-dot"></span><span>${node.code}</span>`;
      btn.title = `${node.code} — ${node.title}`;
      btn.addEventListener('click', () => {
        selectNode(node.id, true);
      });
      pinsOverlay.appendChild(btn);
      pinElements.set(node.id, btn);
    }
  }

  // Build Bottom 15-Node Corridor Index Strip
  const nodeRibbon = document.getElementById('node-ribbon');
  const ribbonButtons = new Map<string, HTMLButtonElement>();
  if (nodeRibbon) {
    nodeRibbon.innerHTML = '';
    for (const node of INSPECTION_NODES) {
      const pill = document.createElement('button');
      pill.type = 'button';
      pill.className = 'ribbon-pill';
      const shortTitle = node.title.split('(')[0]!.trim().slice(0, 20);
      pill.textContent = `${node.code} ${shortTitle}`;
      pill.title = `${node.code}: ${node.title} (${node.kmLabel})`;
      pill.addEventListener('click', () => {
        selectNode(node.id, true);
      });
      nodeRibbon.appendChild(pill);
      ribbonButtons.set(node.id, pill);
    }
  }

  populateProfileModal();

  // Stage & Overview Navigation
  const overviewBtn = document.getElementById('btn-stage-overview');
  const stageBtns = document.querySelectorAll<HTMLButtonElement>('[data-stage-btn]');

  function highlightStageButtons(mode: 'overview' | StageId): void {
    activeViewMode = mode;
    overviewBtn?.classList.toggle('is-active', mode === 'overview');
    stageBtns.forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.stageBtn === mode);
    });
  }

  overviewBtn?.addEventListener('click', () => {
    highlightStageButtons('overview');
    getWorld()?.flyToOverview();
  });

  stageBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const st = btn.dataset.stageBtn as StageId;
      highlightStageButtons(st);
      getWorld()?.flyToStage(st);
      const firstInStage = INSPECTION_NODES.find((n) => n.stageId === st);
      if (firstInStage) {
        renderInspector(firstInStage, latestSnapshot);
      }
    });
  });

  // Cutaway / Flow / Guided Tour Toggles
  const cutawayBtn = document.getElementById('btn-toggle-cutaway');
  cutawayBtn?.addEventListener('click', () => {
    cutawayEnabled = !cutawayEnabled;
    cutawayBtn.classList.toggle('is-active', cutawayEnabled);
    getWorld()?.setCutawayMode(cutawayEnabled);
  });

  const flowBtn = document.getElementById('btn-toggle-flow');
  flowBtn?.addEventListener('click', () => {
    flowEnabled = !flowEnabled;
    flowBtn.classList.toggle('is-active', flowEnabled);
    getWorld()?.setFlowVisible(flowEnabled);
  });

  const tourBtn = document.getElementById('btn-toggle-tour');
  const tourLabel = document.getElementById('lbl-tour-btn');
  let tourRunning = false;
  tourBtn?.addEventListener('click', () => {
    getWorld()?.setGuidedTour(!tourRunning);
  });

  // Side Sheet Collapse / Reopen
  const dockLeft = document.getElementById('dock-left');
  const dockRight = document.getElementById('dock-right');
  const reopenLeft = document.getElementById('btn-reopen-left');
  const reopenRight = document.getElementById('btn-reopen-right');

  document.getElementById('btn-collapse-left')?.addEventListener('click', () => {
    dockLeft?.classList.add('is-collapsed');
    if (reopenLeft) reopenLeft.style.display = 'inline-flex';
  });
  reopenLeft?.addEventListener('click', () => {
    dockLeft?.classList.remove('is-collapsed');
    reopenLeft.style.display = 'none';
  });

  document.getElementById('btn-collapse-right')?.addEventListener('click', () => {
    dockRight?.classList.add('is-collapsed');
    if (reopenRight) reopenRight.style.display = 'inline-flex';
  });
  reopenRight?.addEventListener('click', () => {
    dockRight?.classList.remove('is-collapsed');
    reopenRight.style.display = 'none';
    pinElements.get(activeNodeId)?.classList.add('is-active');
    ribbonButtons.get(activeNodeId)?.classList.add('is-active');
  });

  // Modals (18 Rumah Meter & KPBU Corporate Profile)
  const modalRm = document.getElementById('modal-rm');
  const modalProfile = document.getElementById('modal-profile');

  document.getElementById('btn-open-rm-modal')?.addEventListener('click', () => {
    renderRumahMeterModal(latestSnapshot);
    modalRm?.classList.remove('is-hidden');
  });
  document.getElementById('btn-open-profile-modal')?.addEventListener('click', () => {
    modalProfile?.classList.remove('is-hidden');
  });
  document.getElementById('btn-jump-rm-3d')?.addEventListener('click', () => {
    modalRm?.classList.add('is-hidden');
    selectNode('rumah-meter-chamber', true);
  });

  document.querySelectorAll<HTMLButtonElement>('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.dataset.closeModal;
      if (targetId) document.getElementById(targetId)?.classList.add('is-hidden');
    });
  });

  // Inspector Prev / Next / Focus Buttons
  document.getElementById('btn-prev-node')?.addEventListener('click', () => {
    const idx = INSPECTION_NODES.findIndex((n) => n.id === activeNodeId);
    const prevIdx = (idx - 1 + INSPECTION_NODES.length) % INSPECTION_NODES.length;
    selectNode(INSPECTION_NODES[prevIdx]!.id, true);
  });
  document.getElementById('btn-next-node')?.addEventListener('click', () => {
    const idx = INSPECTION_NODES.findIndex((n) => n.id === activeNodeId);
    const nextIdx = (idx + 1) % INSPECTION_NODES.length;
    selectNode(INSPECTION_NODES[nextIdx]!.id, true);
  });
  document.getElementById('btn-refocus-node')?.addEventListener('click', () => {
    selectNode(activeNodeId, true);
  });

  // Scenario Presets & Sliders
  const scenarioBtns = document.querySelectorAll<HTMLButtonElement>('[data-scenario]');
  scenarioBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const sc = btn.dataset.scenario as OperationalScenarioId;
      controlsState.scenario = sc;
      scenarioStartMs = performance.now();
      scenarioBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
      refreshSimulationTick();
    });
  });

  const bindRange = (id: string, onInput: (val: number) => void) => {
    const input = document.getElementById(id) as HTMLInputElement | null;
    input?.addEventListener('input', () => {
      if (controlsState.scenario !== 'normal') {
        controlsState.scenario = 'normal';
        scenarioBtns.forEach((b) =>
          b.classList.toggle('is-active', b.dataset.scenario === 'normal')
        );
      }
      onInput(Number(input.value));
      refreshSimulationTick();
    });
  };

  bindRange('ctrl-main-pumps', (v) => (controlsState.mainDutyPumps = v));
  bindRange('ctrl-vfd-hz', (v) => (controlsState.vfdFrequencyHz = v));
  bindRange('ctrl-cl2-dose', (v) => (controlsState.chlorineDoseMgL = v));
  bindRange('ctrl-main-valve', (v) => (controlsState.mainValveOpenPct = v));
  bindRange('ctrl-booster-pumps', (v) => (controlsState.boosterDutyPumps = v));

  function selectNode(nodeId: string, flyCamera: boolean): void {
    const node = INSPECTION_NODES.find((n) => n.id === nodeId);
    if (!node) return;
    activeNodeId = node.id;
    highlightStageButtons(node.stageId);

    dockRight?.classList.remove('is-collapsed');
    if (reopenRight) reopenRight.style.display = 'none';

    pinElements.forEach((el, id) => el.classList.toggle('is-active', id === node.id));
    ribbonButtons.forEach((el, id) => {
      const active = id === node.id;
      el.classList.toggle('is-active', active);
      if (active && typeof el.scrollIntoView === 'function') {
        el.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      }
    });

    renderInspector(node, latestSnapshot);
    if (flyCamera) {
      getWorld()?.flyToNode(node.id);
    }
  }

  function renderLeftKpis(snap: SystemHydraulicSnapshot): void {
    const setTxt = (id: string, val: string) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };

    setTxt('scenario-banner', snap.scenarioBanner.replace(/•/g, '·'));
    setTxt(
      'lbl-ctrl-pumps',
      `${snap.mainActivePumps} Duty / ${snap.mainStandbyPumps} Stby`
    );
    setTxt('lbl-ctrl-vfd', `${snap.vfdFrequencyHz.toFixed(1)} Hz`);
    setTxt('lbl-ctrl-cl2', `${snap.chlorineDoseMgL.toFixed(2)} mg/L`);
    setTxt('lbl-ctrl-valve', `${snap.mainValveOpenPct}%`);
    setTxt(
      'lbl-ctrl-booster',
      `${snap.boosterActivePumps} Duty / ${5 - snap.boosterActivePumps} Stby`
    );

    setTxt(
      'kpi-intake-flow',
      `${snap.capturedIntakeLps.toLocaleString('id-ID')} L/s`
    );
    setTxt(
      'kpi-weir-sub',
      `Limpas: ${snap.overflowWeirLps.toLocaleString('id-ID')} L/s`
    );
    setTxt(
      'kpi-pressures',
      `${snap.mainDischargeBar.toFixed(1)} / ${snap.boosterDischargeBar.toFixed(1)} bar`
    );
    setTxt('kpi-velocity-sub', `Alir: ${snap.trunkVelocityMs.toFixed(2)} m/s`);
    setTxt(
      'kpi-power',
      `${(snap.mainPowerMw + snap.boosterPowerMw).toFixed(2)} MW`
    );
    setTxt(
      'kpi-amp-sub',
      `${snap.panelCurrentAmp} A · ${snap.specificEnergyKwhM3.toFixed(3)} kWh/m³`
    );
    setTxt('kpi-chlorine', `${snap.terminalResidualCl2MgL.toFixed(2)} mg/L`);
    setTxt('kpi-surge-sub', `Surge: ${snap.surgeStateLabel}`);

    // Update top-center live summary strip
    setTxt('strip-flow', `${snap.capturedIntakeLps.toLocaleString('id-ID')} L/s`);
    setTxt('strip-pressure', `${snap.mainDischargeBar.toFixed(1)} bar`);
    setTxt('strip-pumps', `${snap.mainActivePumps}/9 Operasi`);
  }

  function renderContextualUnitLiveBox(
    node: InspectionNode,
    snap: SystemHydraulicSnapshot
  ): void {
    const liveBox = document.getElementById('inspector-live-box');
    if (!liveBox) return;

    if (node.id === 'rumah-meter-chamber') {
      const rm =
        snap.offtakes.find((o) => o.index === controlsState.selectedRmIndex) ??
        snap.offtakes[snap.offtakes.length - 1]!;
      const optionsHtml = snap.offtakes
        .map(
          (o) =>
            `<option value="${o.index}" ${o.index === rm.index ? 'selected' : ''}>${o.name.replace('•', '·')} (KM ${o.km} · DN ${o.trunkDiameterMm})</option>`
        )
        .join('');

      liveBox.innerHTML = `
        <div class="section-heading">Telemetri Stasiun Rumah Meter</div>
        <select id="rm-inline-select" class="tech-select">
          ${optionsHtml}
        </select>
        <div class="kpi-grid">
          <div class="kpi-box"><span class="kpi-label">Debit Magmeter</span><span class="kpi-value">${rm.actualFlowLps} L/s</span><span class="kpi-sub">Desain: ${rm.designFlowLps} L/s</span></div>
          <div class="kpi-box"><span class="kpi-label">Inlet / PRV Outlet</span><span class="kpi-value">${rm.liveInletBar} → ${rm.liveOutletBar} bar</span><span class="kpi-sub">Cabang DN ${rm.branchDiameterMm}</span></div>
          <div class="kpi-box"><span class="kpi-label">Residu Klor Bebas</span><span class="kpi-value">${rm.residualChlorineMgL} mg/L</span><span class="kpi-sub">Batas ≥ 0.20 mg/L</span></div>
          <div class="kpi-box"><span class="kpi-label">Status Offtake</span><span class="kpi-value" style="font-size:11.5px;">${rm.status}</span><span class="kpi-sub">${rm.offtakerName}</span></div>
        </div>
      `;
      const sel = document.getElementById('rm-inline-select') as HTMLSelectElement | null;
      sel?.addEventListener('change', () => {
        controlsState.selectedRmIndex = Number(sel.value);
        renderContextualUnitLiveBox(node, latestSnapshot);
      });
      return;
    }

    let metrics: Array<[string, string, string]> = [];
    if (node.stageId === 'hulu') {
      metrics = [
        [
          'Debit Sadap Masuk',
          `${snap.capturedIntakeLps.toLocaleString('id-ID')} L/s`,
          `Sumber: ${snap.naturalSpringLps.toLocaleString('id-ID')} L/s`,
        ],
        [
          'Bukaan Pintu Sadap',
          `${snap.sluiceGateOpenPct}%`,
          `Muka Wet Well: ${snap.wetWellLevelM} m`,
        ],
      ];
    } else if (node.stageId === 'pengolahan') {
      metrics = [
        [
          'Putaran & Tekanan',
          `${snap.pumpShaftRpm} RPM`,
          `Header: ${snap.mainDischargeBar} bar`,
        ],
        [
          'Rasio Air / Udara Surge',
          `${snap.surgeWaterFillPct}% / ${snap.surgeAirCushionPct}%`,
          `Cl₂ Clearwell: ${snap.clearwellCl2MgL} mg/L`,
        ],
      ];
    } else if (node.stageId === 'transmisi') {
      metrics = [
        [
          'Kecepatan & Katodik',
          `${snap.trunkVelocityMs} m/s`,
          `ICCP: ${snap.iccpPotentialMv} mV CSE`,
        ],
        [
          'Tekanan Booster',
          `${snap.boosterSuctionBar} → ${snap.boosterDischargeBar} bar`,
          `Katup Udara: ${snap.airValveState}`,
        ],
      ];
    } else {
      metrics = [
        [
          'Total Serah Terima',
          `${snap.totalDeliveredLps.toLocaleString('id-ID')} L/s`,
          `Level GFS: ${snap.gfsReservoirFillPct}%`,
        ],
        [
          'Residu Klor Akhir',
          `${snap.terminalResidualCl2MgL} mg/L`,
          'Permenkes No. 2/2023',
        ],
      ];
    }

    liveBox.innerHTML = `
      <div class="section-heading">Telemetri Unit</div>
      <div class="kpi-grid">
        ${metrics
          .map(
            ([lbl, val, sub]) => `
          <div class="kpi-box">
            <span class="kpi-label">${lbl}</span>
            <span class="kpi-value">${val}</span>
            <span class="kpi-sub">${sub}</span>
          </div>`
          )
          .join('')}
      </div>
    `;
  }

  function renderInspector(node: InspectionNode, snap: SystemHydraulicSnapshot): void {
    const stageObj = OPERATIONAL_STAGES.find((s) => s.id === node.stageId);
    const kicker = document.getElementById('inspector-stage-kicker');
    if (kicker) {
      const stageLabel = stageObj ? STAGE_NAMES[stageObj.id] : '';
      kicker.textContent = `Unit ${String(node.order).padStart(2, '0')} / ${INSPECTION_NODES.length} · ${stageLabel}`;
    }

    const titleEl = document.getElementById('inspector-title');
    if (titleEl) titleEl.textContent = node.title;

    const subEl = document.getElementById('inspector-subtitle');
    if (subEl) subEl.textContent = node.subtitle.replace(/•/g, '·');

    const badgesEl = document.getElementById('inspector-badges');
    if (badgesEl) {
      badgesEl.innerHTML = `
        <span class="badge-chip">${node.code}</span>
        <span class="badge-chip">${node.kmLabel}</span>
        <span class="badge-chip">${node.elevationLabel}</span>
      `;
    }

    renderContextualUnitLiveBox(node, snap);

    const procEl = document.getElementById('inspector-process-desc');
    if (procEl) procEl.textContent = node.fluidProcessDescription;

    const partsEl = document.getElementById('inspector-parts-list');
    if (partsEl) {
      partsEl.innerHTML = node.mechanicalParts
        .map(
          (p, index) => `
          <div class="part-item">
            <div class="part-idx">${String(index + 1).padStart(2, '0')}</div>
            <div>
              <div class="part-name">${p.name}</div>
              <div class="part-role">${p.role}</div>
              <div class="part-spec">${p.spec.replace(/•/g, '·')}</div>
            </div>
          </div>`
        )
        .join('');
    }

    const specsTbody = document.getElementById('inspector-specs-tbody');
    if (specsTbody) {
      specsTbody.innerHTML = Object.entries(node.technicalSpecs)
        .map(([k, v]) => `<tr><td>${k}</td><td>${v.replace(/•/g, '·')}</td></tr>`)
        .join('');
    }

    const photoCard = document.getElementById('inspector-photo-card');
    const photoImg = document.getElementById('inspector-photo-img') as HTMLImageElement | null;
    const photoCap = document.getElementById('inspector-photo-caption');
    if (photoCard && photoImg && photoCap) {
      if (node.referenceImage) {
        photoImg.src = node.referenceImage;
        photoCap.textContent = node.referenceCaption ?? '';
        photoCard.style.display = 'block';
      } else {
        photoCard.style.display = 'none';
      }
    }
  }

  function renderRumahMeterModal(snap: SystemHydraulicSnapshot): void {
    const allocGrid = document.getElementById('modal-alloc-grid');
    if (allocGrid) {
      allocGrid.innerHTML = snap.regions
        .map(
          (r) => `
          <div class="alloc-card" style="border-left: 3px solid ${r.colorHex};">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <strong style="font-size:12px;color:var(--ink-primary);">${r.label}</strong>
              <span class="badge-chip">${r.fulfillmentPct}%</span>
            </div>
            <div style="font-family:var(--font-mono);font-size:13.5px;font-weight:700;color:var(--accent-cobalt);margin-top:4px;">
              ${r.actualLps.toLocaleString('id-ID')} / ${r.designLps.toLocaleString('id-ID')} L/s
            </div>
          </div>`
        )
        .join('');
    }

    const rmGrid = document.getElementById('modal-rm-grid');
    if (rmGrid) {
      rmGrid.innerHTML = snap.offtakes
        .map(
          (o) => `
          <div class="rm-tile ${o.index === controlsState.selectedRmIndex ? 'is-selected' : ''}" data-rm-tile="${o.index}">
            <div style="display:flex;justify-content:space-between;font-family:var(--font-mono);font-size:10px;color:var(--accent-cobalt);font-weight:600;">
              <span>${o.code} · KM ${o.km}</span>
              <span>DN ${o.trunkDiameterMm}</span>
            </div>
            <div style="font-size:12px;font-weight:600;color:var(--ink-primary);margin-top:3px;">${o.name.replace('•', '·')}</div>
            <div style="font-size:10.5px;color:var(--ink-muted);margin-top:2px;">${o.offtakerName}</div>
            <div style="display:flex;justify-content:space-between;margin-top:7px;padding-top:6px;border-top:1px solid var(--border-hairline);font-family:var(--font-mono);font-size:10.5px;">
              <span style="color:var(--ink-primary);"><strong>${o.actualFlowLps}</strong> L/s</span>
              <span style="color:var(--ink-secondary);">${o.liveInletBar}→${o.liveOutletBar} bar</span>
              <span style="color:var(--status-ok);">${o.residualChlorineMgL} mg/L</span>
            </div>
          </div>`
        )
        .join('');

      rmGrid.querySelectorAll<HTMLElement>('[data-rm-tile]').forEach((tile) => {
        tile.addEventListener('click', () => {
          controlsState.selectedRmIndex = Number(tile.dataset.rmTile);
          document.getElementById('modal-rm')?.classList.add('is-hidden');
          selectNode('rumah-meter-chamber', true);
        });
      });
    }
  }

  function populateProfileModal(): void {
    const body = document.getElementById('modal-profile-body');
    if (!body) return;
    const fg = COMPANY_PROFILE.financialAndGovernance;
    body.innerHTML = `
      <div class="info-columns">
        <div class="info-sheet">
          <div class="section-heading">Profil Badan Usaha Pelaksana (BUP)</div>
          <p class="body-copy"><strong>${COMPANY_PROFILE.legalName}</strong> (${COMPANY_PROFILE.incorporationDeed}) merupakan perusahaan konsorsium pelaksana Proyek Strategis Nasional KPBU SPAM Regional Umbulan yang diresmikan pada <strong>${COMPANY_PROFILE.inauguration}</strong>.</p>
          <div class="parts-list" style="margin-top:10px;">
            ${COMPANY_PROFILE.shareholders
              .map(
                (s, idx) => `
              <div class="part-item">
                <div class="part-idx">0${idx + 1}</div>
                <div>
                  <div class="part-name">${s.entity} — ${s.ownershipPercent}%</div>
                  <div class="part-role">${s.role}</div>
                </div>
              </div>`
              )
              .join('')}
          </div>
        </div>

        <div class="info-sheet">
          <div class="section-heading">Struktur KPBU BOT &amp; Skema Air Minum Curah</div>
          <table class="spec-table">
            <tbody>
              <tr><td>Skema Konsesi</td><td>${COMPANY_PROFILE.concessionScheme}</td></tr>
              <tr><td>PJPK</td><td>${fg.pjpk}</td></tr>
              <tr><td>Offtaker Regional</td><td>${fg.bulkOfftaker}</td></tr>
              <tr><td>Nilai Investasi &amp; VGF</td><td>${fg.totalInvestment} (VGF ${fg.viabilityGapFund})</td></tr>
              <tr><td>Penjaminan &amp; Kreditur</td><td>${fg.guaranteeProvider} · ${fg.lenders}</td></tr>
              <tr><td>Model Pendapatan</td><td>${fg.revenueModel}</td></tr>
              <tr><td>Standar Mutu Air</td><td>${fg.qualityStandard}</td></tr>
              <tr><td>Lokasi Operasi</td><td>${COMPANY_PROFILE.headOffice} · ${COMPANY_PROFILE.plantLocation}</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function refreshSimulationTick(): void {
    const elapsedSec = (performance.now() - scenarioStartMs) / 1000;
    latestSnapshot = computeHydraulicSnapshot(controlsState, elapsedSec);
    renderLeftKpis(latestSnapshot);
    const activeNode = INSPECTION_NODES.find((n) => n.id === activeNodeId);
    if (activeNode) {
      const activeTag = document.activeElement?.id;
      if (activeTag !== 'rm-inline-select') {
        renderContextualUnitLiveBox(activeNode, latestSnapshot);
      }
    }
    getWorld()?.syncHydraulicSnapshot(latestSnapshot);
  }

  const simInterval = window.setInterval(() => {
    if (controlsState.scenario !== 'normal') {
      refreshSimulationTick();
    }
  }, 240);

  // Initial populate: keep BOTH side panels closed by default until user interacts
  renderLeftKpis(latestSnapshot);
  renderInspector(INSPECTION_NODES[0]!, latestSnapshot);

  return {
    onNodeSelectedFrom3D: (nodeId: string) => {
      selectNode(nodeId, false);
    },
    onNodeHoveredFrom3D: (nodeId: string | null) => {
      pinElements.forEach((el, id) =>
        el.classList.toggle('is-hovered', id === nodeId)
      );
    },
    updateProjectedPins: (pins: readonly ProjectedPin[]) => {
      for (const p of pins) {
        const el = pinElements.get(p.nodeId);
        if (!el) continue;
        const showPin =
          p.visible &&
          (activeViewMode === 'overview' ||
            p.stageId === activeViewMode ||
            p.nodeId === activeNodeId ||
            p.distanceToCamera < 26);
        if (!showPin) {
          el.style.display = 'none';
        } else {
          el.style.display = 'inline-flex';
          el.style.transform = `translate3d(${p.x}px, ${p.y}px, 0) translate(-50%, -100%)`;
        }
      }
    },
    onTourStateChanged: (running: boolean) => {
      tourRunning = running;
      tourBtn?.classList.toggle('is-active', running);
      if (tourLabel) {
        tourLabel.textContent = running ? 'Hentikan Tur' : 'Tur Hulu–Hilir';
      }
    },
    updatePerfStats: (stats) => {
      const el = document.getElementById('perf-readout');
      if (el) {
        el.textContent = `WebGL ${stats.tier} · ${stats.fps} FPS · ${(stats.triangles / 1000).toFixed(1)}k Tris`;
      }
    },
    getControls: () => ({ ...controlsState }),
    getLatestSnapshot: () => latestSnapshot,
    dispose: () => {
      window.clearInterval(simInterval);
    },
  };
}
