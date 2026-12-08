import { initScrollDepth } from './depthScroll';
import { detectBrowserCapability } from './performance';
import { initNavigation, initPipeline } from './pipeline';
import { initScadaDashboard } from './scadaDashboard';
import type { CameraPreset, Hero3DController } from './scene3d';
import { initTiltCards } from './tilt3d';

/**
 * Bootstraps navigation, 97 KM pipeline flow, Schneider Electric SCADA simulation,
 * 3D card tilt/depth layering, and lazy-loaded Three.js Hero 3D scene with
 * automatic 2D/static fallback for low-spec or reduced-motion devices.
 */
function bootstrap(): void {
  const capability = detectBrowserCapability();
  const isFallback = capability.mode === '2d-fallback';

  initNavigation();
  initPipeline();
  initScadaDashboard(capability);

  initTiltCards(isFallback);
  initScrollDepth(isFallback);

  const hero3dStage = document.getElementById('hero-3d-stage');
  const hero3dCanvas = document.getElementById('hero-3d-canvas') as HTMLCanvasElement | null;
  const hero2dFallback = document.getElementById('hero-2d-fallback');
  const heroModeToggle = document.getElementById('btn-toggle-hero-mode');
  const heroPresetBar = document.getElementById('hero-3d-presets');
  const heroModeLabel = document.getElementById('hero-mode-badge');

  let controller: Hero3DController | null = null;
  let showing3D = !isFallback;

  const setHeroVisualMode = (enable3D: boolean) => {
    showing3D = enable3D;
    if (hero3dStage) {
      hero3dStage.classList.toggle('hidden', !enable3D);
    }
    if (hero2dFallback) {
      hero2dFallback.classList.toggle('opacity-0', enable3D);
      hero2dFallback.classList.toggle('pointer-events-none', enable3D);
    }
    if (heroPresetBar) {
      heroPresetBar.classList.toggle('hidden', !enable3D);
    }
    if (heroModeToggle) {
      heroModeToggle.textContent = enable3D ? 'Foto Fasilitas (2D)' : 'Mode 3D Interaktif';
    }
    if (heroModeLabel) {
      heroModeLabel.textContent = enable3D ? '3D WebGL Interaktif' : 'Mode 2D Optimal';
    }
  };

  if (isFallback || !hero3dCanvas || !hero3dStage) {
    setHeroVisualMode(false);
    if (heroModeToggle && isFallback) {
      heroModeToggle.classList.add('hidden');
    }
    return;
  }

  let hasLoaded3D = false;

  const load3DScene = async () => {
    if (hasLoaded3D || !hero3dCanvas) return;
    hasLoaded3D = true;

    try {
      const { initHero3DScene } = await import('./scene3d');
      const mode3d = capability.mode === 'lite-3d' ? 'lite-3d' : 'full-3d';
      controller = initHero3DScene(hero3dCanvas, mode3d, () => {
        if (showing3D) {
          setHeroVisualMode(true);
        }
      });

      // Wire camera preset buttons
      document.querySelectorAll<HTMLButtonElement>('[data-camera-preset]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const preset = (btn.getAttribute('data-camera-preset') || 'overview') as CameraPreset;
          controller?.setPreset(preset);

          document.querySelectorAll<HTMLButtonElement>('[data-camera-preset]').forEach((other) => {
            const active = other === btn;
            other.className = active
              ? 'px-2.5 py-1 rounded-lg text-[10px] font-bold bg-blue-600 text-white shadow-xs transition cursor-pointer'
              : 'px-2.5 py-1 rounded-lg text-[10px] font-bold bg-white/85 text-slate-600 hover:text-blue-700 border border-slate-200/80 transition cursor-pointer';
          });
        });
      });

      window.addEventListener('umbulan:scada-update', (ev) => {
        const detail = (ev as CustomEvent<{ stationId?: 'umbulan' | 'booster'; intensity?: number }>).detail;
        if (detail?.stationId) controller?.setActiveStation(detail.stationId);
        if (typeof detail?.intensity === 'number') controller?.setFlowIntensity(detail.intensity);
      });
    } catch {
      // Graceful fallback to 2D facility card if WebGL initialization fails
      setHeroVisualMode(false);
      heroModeToggle?.classList.add('hidden');
    }
  };

  // Lazy load Three.js only when hero is visible + idle
  const triggerLazyLoad = () => {
    const scheduleIdle = (
      window as Window & { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number }
    ).requestIdleCallback;

    if (typeof scheduleIdle === 'function') {
      scheduleIdle(() => void load3DScene(), { timeout: 600 });
    } else {
      setTimeout(() => void load3DScene(), 80);
    }
  };

  if (typeof IntersectionObserver !== 'undefined') {
    const heroObserver = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          heroObserver.disconnect();
          triggerLazyLoad();
        }
      },
      { threshold: 0.05 }
    );
    heroObserver.observe(hero2dFallback || hero3dStage);
  } else {
    triggerLazyLoad();
  }

  heroModeToggle?.addEventListener('click', () => {
    const nextState = !showing3D;
    if (nextState && !hasLoaded3D) {
      void load3DScene();
    }
    setHeroVisualMode(nextState);
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}
