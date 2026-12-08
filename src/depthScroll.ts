/**
 * Initializes scroll-linked 3D depth layering (`[data-depth]`) and
 * smooth viewport depth transitions (`[data-reveal]`) without interfering
 * with the sticky HUD or existing pipeline scroll behavior.
 */
export function initScrollDepth(disabled = false): void {
  if (typeof window === 'undefined') return;

  const revealTargets = document.querySelectorAll<HTMLElement>('[data-reveal]');
  if (disabled || typeof IntersectionObserver === 'undefined') {
    revealTargets.forEach((el) => el.classList.add('is-revealed'));
    return;
  }

  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-revealed');
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
  );

  revealTargets.forEach((el) => revealObserver.observe(el));

  const depthLayers = document.querySelectorAll<HTMLElement>('[data-depth]');
  if (depthLayers.length === 0) return;

  let rafPending = false;
  const updateDepth = () => {
    rafPending = false;
    const vh = window.innerHeight || 800;

    depthLayers.forEach((el) => {
      const depth = Number(el.getAttribute('data-depth') || '0');
      if (!Number.isFinite(depth) || depth === 0) return;

      const rect = el.getBoundingClientRect();
      // Compute offset only while element or its parent is near viewport
      if (rect.bottom < -vh * 0.5 || rect.top > vh * 1.5) return;

      const centerDelta = (rect.top + rect.height / 2 - vh / 2) / vh;
      const translateY = Math.max(-28, Math.min(28, centerDelta * depth * 45));
      el.style.transform = `translate3d(0, ${translateY.toFixed(1)}px, 0)`;
    });
  };

  const requestDepthTick = () => {
    if (!rafPending) {
      rafPending = true;
      requestAnimationFrame(updateDepth);
    }
  };

  window.addEventListener('scroll', requestDepthTick, { passive: true });
  window.addEventListener('resize', requestDepthTick, { passive: true });
  requestDepthTick();
}
