import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FLAVOURS,
  FRAME_W,
  INTERACTION_PAUSE_MS,
  SHEET_SIZE,
  TRANSITION_MS,
  getSheetProxyUrl,
} from '../data/flavours';
import {
  computeCrop,
  computeTransitionState,
  computeViewportLayout,
  computeWordMetrics,
  cover,
  detectSwipeDirection,
  getTabDirection,
  shouldAutoplayAdvance,
  wrapIndex,
} from './sliderMath';

test('getSheetProxyUrl builds exact images.higgs.ai WebP proxy URL', () => {
  const raw = 'https://d8j0ntlcm91z4.cloudfront.net/test/file.png';
  const expected =
    'https://images.higgs.ai/?default=1&output=webp&w=2048&q=85&url=' +
    encodeURIComponent(raw);
  assert.equal(getSheetProxyUrl(raw), expected);
  assert.equal(FLAVOURS.length, 4);
  for (const f of FLAVOURS) {
    assert.ok(f.sheetUrl.startsWith('https://images.higgs.ai/?default=1&output=webp&w=2048&q=85&url='));
  }
});

test('computeCrop calculates exact sprite dimensions and negative offsets', () => {
  const berryBottle = FLAVOURS[0].items[0]; // [233, 60, 598, 917]
  const crop = computeCrop(berryBottle, 372);
  const s = 372 / 598;
  assert.equal(crop.w, 372);
  assert.ok(Math.abs(crop.h - 917 * s) < 1e-9);
  assert.ok(Math.abs(crop.bgW - SHEET_SIZE * s) < 1e-9);
  assert.ok(Math.abs(crop.bgH - SHEET_SIZE * s) < 1e-9);
  assert.ok(Math.abs(crop.bgX - -233 * s) < 1e-9);
  assert.ok(Math.abs(crop.bgY - -60 * s) < 1e-9);
});

test('computeViewportLayout handles desktop, large screen, landscape phone, and mobile', () => {
  // Exact desktop 1440x900
  const d = computeViewportLayout(1440, 900);
  assert.equal(d.isMobile, false);
  assert.equal(d.u, 1);
  assert.equal(d.fy, 0);
  assert.equal(d.n, 1);
  assert.equal(d.visibleFrameW, 1440);

  // Short landscape phone 844x390 keeps desktop layout, --n bottoms out at 0.5
  const land = computeViewportLayout(844, 390);
  assert.equal(land.isMobile, false);
  assert.ok(Math.abs(land.u - 390 / 900) < 1e-9);
  assert.equal(land.n, 0.5);

  // Ultra-wide caps --n at 1.3
  const wide = computeViewportLayout(2880, 1800);
  assert.equal(wide.isMobile, false);
  assert.equal(wide.u, 2);
  assert.equal(wide.n, 1.3);

  // Mobile portrait 390x844
  const m = computeViewportLayout(390, 844);
  assert.equal(m.isMobile, true);
  assert.equal(m.fy, 8);
  assert.equal(m.n, 1);
  assert.ok(Math.abs(m.u - 390 / 640) < 1e-9);
  assert.ok(Math.abs(m.visibleFrameW - 640) < 1e-9);
});

test('computeWordMetrics keeps cap line centered at 403.5 and tightens long words', () => {
  // Short word (Berry/Kiwi)
  const short = computeWordMetrics(260, false, FRAME_W, 240);
  assert.equal(short.fontSize, 445);
  assert.equal(short.letterSpacingEm, 0.005);
  assert.ok(Math.abs(short.top - 180.555) < 0.01);

  // Long word (Strawberry-like ink width at 100px = 545)
  const long = computeWordMetrics(560, false, FRAME_W, 545);
  assert.equal(long.letterSpacingEm, -0.035);
  assert.ok(Math.abs(long.fontSize - (1400 / 545) * 100) < 0.01);
  // Cap center stays at 403.5
  const capCenter = long.baseline - (0.698 * long.fontSize) / 2;
  assert.ok(Math.abs(capCenter - 403.5) < 1e-9);

  // Mobile fits 92% of visibleFrameW
  const mobile = computeWordMetrics(260, true, 640, 240);
  assert.equal(mobile.letterSpacingEm, -0.035);
  assert.ok(mobile.fontSize < 445);
  assert.ok(Math.abs(mobile.fontSize - ((640 * 0.92) / 240) * 100) < 0.01);
});

test('cover(t) matches measured table endpoints and stays monotonic', () => {
  assert.equal(cover(-0.1), 0);
  assert.equal(cover(0), 0);
  assert.equal(cover(0.583), 0.55);
  assert.equal(cover(1), 1);
  assert.equal(cover(1.2), 1);

  let prev = 0;
  for (let i = 1; i <= 100; i++) {
    const val = cover(i / 100);
    assert.ok(val >= prev, `cover dropped at t=${i / 100}`);
    prev = val;
  }
  // Slow start: less than 0.25 at t=0.546
  assert.ok(cover(0.5) < 0.25);
});

test('computeTransitionState handles forward/backward clip paths, drift, and parallax', () => {
  const startFwd = computeTransitionState(0, 1, 1440);
  assert.equal(startFwd.done, false);
  assert.equal(startFwd.clipPath, 'inset(0 0.0000% 0 0)');
  assert.equal(startFwd.aDriftX, 0);
  assert.ok(Math.abs(startFwd.bOffsets.word - 1440 * 0.4) < 1e-6);
  assert.ok(Math.abs(startFwd.bOffsets.shadow - 1440 * 0.3) < 1e-6);
  assert.ok(Math.abs(startFwd.bOffsets.bottle - 1440 * 0.15) < 1e-6);
  assert.ok(Math.abs(startFwd.bOffsets.fruit - 1440 * 0.55) < 1e-6);
  assert.ok(Math.abs(startFwd.bOffsets.corner - 1440 * 0.75) < 1e-6);

  const midBack = computeTransitionState(TRANSITION_MS * 0.62, -1, 1440);
  assert.equal(midBack.done, false);
  assert.ok(midBack.clipPath.startsWith('inset(0 0 0 '));
  assert.ok(midBack.aDriftX > 0);
  assert.ok(midBack.bOffsets.corner < midBack.bOffsets.word);

  const end = computeTransitionState(TRANSITION_MS, 1, 1440);
  assert.equal(end.done, true);
  assert.equal(end.c, 1);
  assert.equal(end.k, 1);
  assert.ok(Math.abs(end.aDriftX - -1440 * 0.14) < 1e-6);
  assert.equal(end.bOffsets.word, 0);
  assert.equal(end.bOffsets.corner, 0);
});

test('wrapIndex, getTabDirection, detectSwipeDirection, and shouldAutoplayAdvance', () => {
  assert.equal(wrapIndex(4, 4), 0);
  assert.equal(wrapIndex(-1, 4), 3);
  assert.equal(getTabDirection(0, 2), 1);
  assert.equal(getTabDirection(3, 1), -1);

  assert.equal(detectSwipeDirection(-60, 10), 1); // swipe left -> forward
  assert.equal(detectSwipeDirection(60, -15), -1); // swipe right -> backward
  assert.equal(detectSwipeDirection(30, 5), 0); // below threshold
  assert.equal(detectSwipeDirection(60, 80), 0); // vertical scroll dominates

  assert.equal(shouldAutoplayAdvance(true, false, 7000, 0, INTERACTION_PAUSE_MS), true);
  assert.equal(shouldAutoplayAdvance(true, false, 5999, 0, INTERACTION_PAUSE_MS), false);
  assert.equal(shouldAutoplayAdvance(false, false, 9000, 0, INTERACTION_PAUSE_MS), false);
  assert.equal(shouldAutoplayAdvance(true, true, 9000, 0, INTERACTION_PAUSE_MS), false);
});
