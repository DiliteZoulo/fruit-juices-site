import {
  COVER_TABLE,
  DRIFT_FACTOR,
  FRAME_H,
  FRAME_W,
  INTERACTION_PAUSE_MS,
  PARALLAX_FACTORS,
  SHEET_SIZE,
  SWIPE_THRESHOLD_PX,
  TRANSITION_MS,
  type ItemBox,
  type LayerName,
} from '../data/flavours';

export interface CropGeometry {
  w: number;
  h: number;
  bgW: number;
  bgH: number;
  bgX: number;
  bgY: number;
}

export function computeCrop(box: ItemBox, targetWidth: number): CropGeometry {
  const [bx, by, bw, bh] = box;
  const s = targetWidth / bw;
  return {
    w: targetWidth,
    h: bh * s,
    bgW: SHEET_SIZE * s,
    bgH: SHEET_SIZE * s,
    bgX: -bx * s,
    bgY: -by * s,
  };
}

export interface ViewportLayout {
  isMobile: boolean;
  u: number;
  fy: number;
  n: number;
  visibleFrameW: number;
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function computeViewportLayout(vw: number, vh: number): ViewportLayout {
  const isMobile = vw <= 820 || vh > vw;
  if (isMobile) {
    const u = Math.max(0.01, Math.min(vw / 640, (vh - 200) / 620));
    return {
      isMobile: true,
      u,
      fy: 8,
      n: 1,
      visibleFrameW: Math.min(FRAME_W, vw / u),
    };
  }

  const u = Math.max(0.01, Math.min(vw / FRAME_W, vh / FRAME_H));
  const n = clamp(u, 0.5, 1.3);
  return {
    isMobile: false,
    u,
    fy: 0,
    n,
    visibleFrameW: FRAME_W,
  };
}

export interface WordMetrics {
  fontSize: number;
  letterSpacingEm: number;
  baseline: number;
  top: number;
}

export const WORD_CAP_CENTER_Y = 403.5;
export const WORD_CAP_RATIO = 0.698;
export const WORD_BASELINE_RATIO = 0.85;
export const WORD_MAX_FONT_SIZE = 445;
export const WORD_DEFAULT_TRACKING_EM = 0.005;
export const WORD_TIGHT_TRACKING_EM = -0.035;

/**
 * Computes exact display word font-size, tracking, and vertical box position.
 * inkWidthAt100Default / inkWidthAt100Tight are measured via canvas measureText at 100px.
 */
export function computeWordMetrics(
  inkWidthAt100Default: number,
  isMobile: boolean,
  visibleFrameW: number,
  inkWidthAt100Tight?: number,
): WordMetrics {
  const safeDefault = Math.max(1, inkWidthAt100Default);
  const safeTight = Math.max(1, inkWidthAt100Tight ?? inkWidthAt100Default);

  let fontSize = WORD_MAX_FONT_SIZE;
  let letterSpacingEm = WORD_DEFAULT_TRACKING_EM;

  if (isMobile) {
    const maxAllowed = visibleFrameW * 0.92;
    const defaultAtMax = safeDefault * (WORD_MAX_FONT_SIZE / 100);
    if (defaultAtMax > maxAllowed) {
      letterSpacingEm = WORD_TIGHT_TRACKING_EM;
      fontSize = Math.min(WORD_MAX_FONT_SIZE, (maxAllowed / safeTight) * 100);
    }
  } else {
    const threshold = 1330;
    const targetFill = 1400;
    const defaultAtMax = safeDefault * (WORD_MAX_FONT_SIZE / 100);
    if (defaultAtMax > threshold) {
      letterSpacingEm = WORD_TIGHT_TRACKING_EM;
      fontSize = Math.min(WORD_MAX_FONT_SIZE, (targetFill / safeTight) * 100);
    }
  }

  const baseline = WORD_CAP_CENTER_Y + (WORD_CAP_RATIO * fontSize) / 2;
  const top = baseline - WORD_BASELINE_RATIO * fontSize;

  return {
    fontSize,
    letterSpacingEm,
    baseline,
    top,
  };
}

export function smoothstep(k: number): number {
  const c = clamp(k, 0, 1);
  return 3 * c * c - 2 * c * c * c;
}

export function easeOutQuad(k: number): number {
  const c = clamp(k, 0, 1);
  return 1 - (1 - c) * (1 - c);
}

export function cover(t: number): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;

  for (let i = 0; i < COVER_TABLE.length - 1; i++) {
    const [t0, c0] = COVER_TABLE[i];
    const [t1, c1] = COVER_TABLE[i + 1];
    if (t >= t0 && t <= t1) {
      const span = t1 - t0;
      const localK = span > 0 ? (t - t0) / span : 1;
      return c0 + (c1 - c0) * smoothstep(localK);
    }
  }
  return 1;
}

export interface TransitionFrameState {
  done: boolean;
  t: number;
  c: number;
  k: number;
  clipPath: string;
  aDriftX: number;
  bOffsets: Record<LayerName, number>;
}

export function computeTransitionState(
  elapsedMs: number,
  dir: 1 | -1,
  frameWidthPx: number,
): TransitionFrameState {
  const t = Math.max(0, elapsedMs / TRANSITION_MS);
  const c = cover(clamp(t, 0, 1));
  const rawK = (t - 0.5) / 0.42;
  const k = easeOutQuad(rawK);
  const done = t >= 1 && rawK >= 1;

  const pct = (c * 100).toFixed(4);
  const clipPath = dir === 1 ? `inset(0 ${pct}% 0 0)` : `inset(0 0 0 ${pct}%)`;
  const aDriftX = -dir * c * DRIFT_FACTOR * frameWidthPx || 0;

  const bFactor = dir * (1 - k) * frameWidthPx;
  const bOffsets: Record<LayerName, number> = {
    word: bFactor * PARALLAX_FACTORS.word,
    shadow: bFactor * PARALLAX_FACTORS.shadow,
    bottle: bFactor * PARALLAX_FACTORS.bottle,
    fruit: bFactor * PARALLAX_FACTORS.fruit,
    corner: bFactor * PARALLAX_FACTORS.corner,
  };

  return {
    done,
    t,
    c,
    k,
    clipPath,
    aDriftX,
    bOffsets,
  };
}

export function wrapIndex(index: number, length: number): number {
  return ((index % length) + length) % length;
}

export function getTabDirection(currentIndex: number, targetIndex: number): 1 | -1 {
  return targetIndex > currentIndex ? 1 : -1;
}

export function detectSwipeDirection(
  dx: number,
  dy: number,
  threshold = SWIPE_THRESHOLD_PX,
): -1 | 0 | 1 {
  const absX = Math.abs(dx);
  const absY = Math.abs(dy);
  if (absX > threshold && absX > absY) {
    return dx < 0 ? 1 : -1;
  }
  return 0;
}

export function shouldAutoplayAdvance(
  isVisible: boolean,
  isTransitioning: boolean,
  nowMs: number,
  lastInteractionMs: number,
  pauseMs = INTERACTION_PAUSE_MS,
): boolean {
  if (!isVisible || isTransitioning) return false;
  return nowMs - lastInteractionMs >= pauseMs;
}
