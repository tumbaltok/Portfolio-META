export interface PipelineMetrics {
  progress: number;
  percentHeight: string;
  miniBarPercent: number;
  currentKm: string;
  currentKmNum: number;
  isEndReached: boolean;
}

/**
 * Pure calculation for 97 KM vertical pipeline scroll progress and HUD values.
 */
export function computePipelineMetrics(
  distanceCovered: number,
  totalDistance: number
): PipelineMetrics {
  if (!Number.isFinite(totalDistance) || totalDistance <= 0) {
    return {
      progress: 0,
      percentHeight: '0.0',
      miniBarPercent: 2,
      currentKm: '0.0',
      currentKmNum: 0,
      isEndReached: false,
    };
  }

  const rawProgress = distanceCovered / totalDistance;
  const progress = Math.max(0, Math.min(1, rawProgress));
  const percentNum = progress * 100;
  const currentKmNum = progress * 97.0;

  return {
    progress,
    percentHeight: percentNum.toFixed(1),
    miniBarPercent: Math.max(2, Number(percentNum.toFixed(1))),
    currentKm: currentKmNum.toFixed(1),
    currentKmNum,
    isEndReached: progress >= 0.98,
  };
}

/**
 * Determines whether a Rumah Meter node matches the active regional filter.
 */
export function resolveRegionVisibility(nodeRegion: string, selectedRegion: string): boolean {
  return selectedRegion === 'all' || nodeRegion === selectedRegion;
}

function safeScrollIntoView(element: Element | null, options: ScrollIntoViewOptions): void {
  if (element && typeof element.scrollIntoView === 'function') {
    element.scrollIntoView(options);
  }
}

declare global {
  interface Window {
    focusStation: (no: number) => void;
    toggleAutoScroll: () => void;
    resetToHulu: () => void;
    filterRegion: (region: string) => void;
  }
}

/**
 * Initializes navbar scroll elevation and mobile drawer navigation.
 */
export function initNavigation(): void {
  const copyrightEl = document.getElementById('copyright-year');
  if (copyrightEl) {
    copyrightEl.textContent = String(new Date().getFullYear());
  }

  const mainNavbar = document.getElementById('main-navbar');
  window.addEventListener(
    'scroll',
    () => {
      if (!mainNavbar) return;
      if (window.scrollY > 12) {
        mainNavbar.classList.add('shadow-md', 'shadow-slate-900/5');
      } else {
        mainNavbar.classList.remove('shadow-md', 'shadow-slate-900/5');
      }
    },
    { passive: true }
  );

  const mobileMenuBtn = document.getElementById('mobile-menu-btn');
  const mobileDrawer = document.getElementById('mobile-drawer');
  const mobileDrawerContent = document.getElementById('mobile-drawer-content');
  const closeDrawerBtn = document.getElementById('close-drawer-btn');
  const mobileLinks = document.querySelectorAll('.mobile-link');

  function openMenu(): void {
    if (!mobileDrawer || !mobileDrawerContent) return;
    mobileDrawer.classList.remove('hidden');
    setTimeout(() => {
      mobileDrawer.classList.add('opacity-100');
      mobileDrawerContent.classList.remove('translate-x-full');
    }, 10);
  }

  function closeMenu(): void {
    if (!mobileDrawer || !mobileDrawerContent) return;
    mobileDrawerContent.classList.add('translate-x-full');
    mobileDrawer.classList.remove('opacity-100');
    setTimeout(() => {
      mobileDrawer.classList.add('hidden');
    }, 300);
  }

  mobileMenuBtn?.addEventListener('click', openMenu);
  closeDrawerBtn?.addEventListener('click', closeMenu);
  mobileDrawer?.addEventListener('click', (e) => {
    if (e.target === mobileDrawer) closeMenu();
  });
  mobileLinks.forEach((link) => link.addEventListener('click', closeMenu));
}

/**
 * Initializes the 97 KM pipeline scroll telemetry, auto-scroll animation,
 * station focusing, and regional filter handlers while preserving global callbacks.
 */
export function initPipeline(): void {
  const pipelineContainer = document.getElementById('pipeline-container');
  const pipeWaterFill = document.getElementById('pipe-water-fill');
  const miniProgressFill = document.getElementById('mini-progress-fill');
  const hudKm = document.getElementById('hud-km');
  const hudStation = document.getElementById('hud-station');
  const hudDiameter = document.getElementById('hud-diameter');
  const rmNodes = document.querySelectorAll<HTMLElement>('.rm-node');
  const rmIndicators = document.querySelectorAll<HTMLElement>('.rm-node .rm-indicator');

  let currentPipelineProgress = 0;
  let lastDispatchedKm = -1;

  function updatePipelineOnScroll(): void {
    if (!pipelineContainer) return;

    const rect = pipelineContainer.getBoundingClientRect();
    const startTrigger = window.innerHeight * 0.72;
    const distanceCovered = startTrigger - rect.top;
    const metrics = computePipelineMetrics(distanceCovered, rect.height);
    currentPipelineProgress = metrics.progress;

    if (pipeWaterFill) pipeWaterFill.style.height = `${metrics.percentHeight}%`;
    if (miniProgressFill) miniProgressFill.style.width = `${metrics.miniBarPercent}%`;
    if (hudKm) hudKm.textContent = `${metrics.currentKm} KM`;

    const waterHeadY = pipeWaterFill ? pipeWaterFill.getBoundingClientRect().bottom : 0;

    let lastActiveStation = 'Mata Air Umbulan (Hulu Transmisi)';
    let lastActiveDiam = 'Ø 1.800 mm';
    let leadingNode: HTMLElement | null = null;

    rmNodes.forEach((node, index) => {
      const indicator = rmIndicators[index];
      if (!indicator || node.offsetParent === null) return;

      const indRect = indicator.getBoundingClientRect();
      const indicatorCenterY = indRect.top + indRect.height / 2;

      if (waterHeadY >= indicatorCenterY) {
        node.classList.add('active-flow');
        lastActiveStation = node.getAttribute('data-name') || lastActiveStation;
        lastActiveDiam = node.getAttribute('data-diam') || lastActiveDiam;
        leadingNode = node;
      } else {
        node.classList.remove('active-flow', 'current-flow');
      }
    });

    rmNodes.forEach((node) => node.classList.remove('current-flow'));
    if (leadingNode && !metrics.isEndReached) {
      (leadingNode as HTMLElement).classList.add('current-flow');
    }

    if (metrics.isEndReached) {
      lastActiveStation = 'Reservoir Giri Gresik (Hilir Transmisi 97 KM)';
      lastActiveDiam = 'Ø 1.100 mm';
    }

    if (hudStation) hudStation.textContent = lastActiveStation;
    if (hudDiameter) hudDiameter.textContent = lastActiveDiam;

    const roundedKm = Math.round(metrics.currentKmNum * 10) / 10;
    if (roundedKm !== lastDispatchedKm) {
      lastDispatchedKm = roundedKm;
      window.dispatchEvent(
        new CustomEvent('umbulan:pipeline-progress', {
          detail: {
            progress: metrics.progress,
            km: metrics.currentKmNum,
            stationName: lastActiveStation,
          },
        })
      );
    }
  }

  window.addEventListener('scroll', updatePipelineOnScroll, { passive: true });
  window.addEventListener('resize', updatePipelineOnScroll, { passive: true });
  setTimeout(updatePipelineOnScroll, 100);

  function focusStation(no: number): void {
    const target = document.getElementById(`station-node-${no}`);
    safeScrollIntoView(target, { behavior: 'smooth', block: 'center' });
  }

  const AUTO_SCROLL_SPEED = 400;
  let autoScrollRaf: number | null = null;
  let isAutoScrolling = false;
  let lastAutoScrollTime = 0;
  let autoScrollStartTime = 0;

  function stopAutoScroll(): void {
    isAutoScrolling = false;
    document.documentElement.classList.add('scroll-smooth');

    pipelineContainer?.classList.remove('pipeline-fast-flow');
    if (autoScrollRaf !== null) {
      cancelAnimationFrame(autoScrollRaf);
      autoScrollRaf = null;
    }

    const btnText = document.getElementById('btn-auto-text');
    const btnIcon = document.getElementById('btn-auto-icon');
    if (btnText) btnText.textContent = 'Alirkan Otomatis';
    if (btnIcon) btnIcon.className = 'fa-solid fa-play text-[10px]';
  }

  function startAutoScroll(): void {
    if (isAutoScrolling) return;
    isAutoScrolling = true;
    autoScrollStartTime = performance.now();
    document.documentElement.classList.remove('scroll-smooth');

    const btnText = document.getElementById('btn-auto-text');
    const btnIcon = document.getElementById('btn-auto-icon');
    if (btnText) btnText.textContent = 'Jeda Aliran';
    if (btnIcon) btnIcon.className = 'fa-solid fa-pause text-[10px]';

    pipelineContainer?.classList.add('pipeline-fast-flow');

    if (autoScrollRaf !== null) cancelAnimationFrame(autoScrollRaf);
    lastAutoScrollTime = performance.now();

    function autoScrollStep(currentTime: number): void {
      if (!isAutoScrolling) return;

      const deltaTime = Math.min(currentTime - lastAutoScrollTime, 64);
      lastAutoScrollTime = currentTime;

      const scrollAmount = (AUTO_SCROLL_SPEED * deltaTime) / 1000;
      window.scrollBy({ top: scrollAmount, behavior: 'instant' as ScrollBehavior });

      if (
        currentPipelineProgress >= 0.99 ||
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 10
      ) {
        stopAutoScroll();
        return;
      }

      autoScrollRaf = requestAnimationFrame(autoScrollStep);
    }

    autoScrollRaf = requestAnimationFrame(autoScrollStep);
  }

  function toggleAutoScroll(): void {
    if (!isAutoScrolling) {
      if (currentPipelineProgress >= 0.95) {
        const jalurSection = document.getElementById('jalur-pipa');
        if (jalurSection) {
          const targetY = jalurSection.getBoundingClientRect().top + window.scrollY;
          window.scrollTo({ top: targetY, behavior: 'instant' as ScrollBehavior });
          updatePipelineOnScroll();
        }
      }
      startAutoScroll();
    } else {
      stopAutoScroll();
    }
  }

  function resetToHulu(): void {
    stopAutoScroll();
    const jalurSection = document.getElementById('jalur-pipa');
    safeScrollIntoView(jalurSection, { behavior: 'smooth' });
  }

  window.addEventListener(
    'wheel',
    (e) => {
      if (isAutoScrolling && performance.now() - autoScrollStartTime > 300 && Math.abs(e.deltaY) > 10) {
        stopAutoScroll();
      }
    },
    { passive: true }
  );

  window.addEventListener(
    'touchmove',
    () => {
      if (isAutoScrolling && performance.now() - autoScrollStartTime > 300) {
        stopAutoScroll();
      }
    },
    { passive: true }
  );

  function filterRegion(region: string): void {
    const buttons = document.querySelectorAll<HTMLElement>('.region-filter-btn');
    buttons.forEach((btn) => {
      if (btn.getAttribute('data-region') === region) {
        btn.className =
          'region-filter-btn px-4 py-2 rounded-xl text-xs font-bold border transition bg-blue-600 text-white border-blue-600 shadow-xs cursor-pointer';
      } else {
        btn.className =
          'region-filter-btn px-4 py-2 rounded-xl text-xs font-bold border transition bg-white text-slate-600 border-slate-200 hover:border-sky-300 hover:text-blue-600 cursor-pointer';
      }
    });

    rmNodes.forEach((node) => {
      const nodeRegion = node.getAttribute('data-region') || '';
      node.style.display = resolveRegionVisibility(nodeRegion, region) ? 'flex' : 'none';
    });

    if (region !== 'all') {
      const firstNodeInRegion = document.querySelector<HTMLElement>(`.rm-node[data-region="${region}"]`);
      safeScrollIntoView(firstNodeInRegion, { behavior: 'smooth', block: 'center' });
    }

    setTimeout(updatePipelineOnScroll, 150);
  }

  window.focusStation = focusStation;
  window.toggleAutoScroll = toggleAutoScroll;
  window.resetToHulu = resetToHulu;
  window.filterRegion = filterRegion;
}
