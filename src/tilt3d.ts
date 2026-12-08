export interface TiltRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface TiltInput {
  pointerX: number;
  pointerY: number;
  rect: TiltRect;
  maxTiltDeg?: number;
  depthZ?: number;
  disabled?: boolean;
}

export interface TiltOutput {
  rotateX: number;
  rotateY: number;
  glareX: number;
  glareY: number;
  transform: string;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * Pure math helper for pointer-driven 3D card tilt and glare coordinates.
 */
export function computeTiltTransform(input: TiltInput): TiltOutput {
  if (input.disabled || input.rect.width <= 0 || input.rect.height <= 0) {
    return {
      rotateX: 0,
      rotateY: 0,
      glareX: 50,
      glareY: 50,
      transform: '',
    };
  }

  const maxTilt = input.maxTiltDeg ?? 7;
  const depthZ = input.depthZ ?? 8;

  const relX = clamp((input.pointerX - input.rect.left) / input.rect.width, 0, 1);
  const relY = clamp((input.pointerY - input.rect.top) / input.rect.height, 0, 1);

  const rotateY = Number(((relX - 0.5) * 2 * maxTilt).toFixed(2));
  const rotateX = Number(((0.5 - relY) * 2 * maxTilt).toFixed(2));
  const glareX = Number((relX * 100).toFixed(1));
  const glareY = Number((relY * 100).toFixed(1));

  return {
    rotateX,
    rotateY,
    glareX,
    glareY,
    transform: `perspective(1100px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateZ(${depthZ}px)`,
  };
}

/**
 * Attaches smooth GPU-accelerated 3D tilt, specular glare, and dynamic elevation
 * shadows to all `[data-tilt]` cards on pointer-capable devices.
 */
export function initTiltCards(disabled = false): void {
  if (disabled || typeof window === 'undefined') return;
  const supportsFinePointer =
    typeof window.matchMedia !== 'function' || window.matchMedia('(pointer: fine)').matches;
  if (!supportsFinePointer) return;

  const cards = document.querySelectorAll<HTMLElement>('[data-tilt]');
  cards.forEach((card) => {
    const maxTiltDeg = Number(card.getAttribute('data-tilt-max') || '6.5');
    const depthZ = Number(card.getAttribute('data-tilt-z') || '10');
    let rafId: number | null = null;
    let latestEvent: PointerEvent | null = null;

    const applyFrame = () => {
      rafId = null;
      if (!latestEvent) return;
      const rect = card.getBoundingClientRect();
      const tilt = computeTiltTransform({
        pointerX: latestEvent.clientX,
        pointerY: latestEvent.clientY,
        rect,
        maxTiltDeg,
        depthZ,
      });

      card.style.transform = tilt.transform;
      card.style.setProperty('--glare-x', `${tilt.glareX}%`);
      card.style.setProperty('--glare-y', `${tilt.glareY}%`);
      card.style.setProperty('--shadow-x', `${(-tilt.rotateY * 1.4).toFixed(1)}px`);
      card.style.setProperty('--shadow-y', `${(14 + tilt.rotateX * 1.4).toFixed(1)}px`);
      card.classList.add('is-tilting');
    };

    card.addEventListener('pointermove', (e) => {
      if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      latestEvent = e;
      if (rafId === null) {
        rafId = requestAnimationFrame(applyFrame);
      }
    });

    card.addEventListener('pointerleave', () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      latestEvent = null;
      card.classList.remove('is-tilting');
      card.style.transform = '';
      card.style.removeProperty('--glare-x');
      card.style.removeProperty('--glare-y');
      card.style.removeProperty('--shadow-x');
      card.style.removeProperty('--shadow-y');
    });
  });
}
