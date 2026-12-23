import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  AUTOPLAY_MS,
  FLAVOURS,
  FRAME_W,
  INTERACTION_PAUSE_MS,
  LAYER_ORDER,
  OPENING_EASING,
  OPENING_FAILSAFE_MS,
  PARALLAX_FACTORS,
  SWIPE_THRESHOLD_PX,
  type FlavourId,
} from './data/flavours';
import { CartDrawer, type CartDrawerStep } from './components/CartDrawer';
import { HeroUI } from './components/HeroUI';
import { SlideView, type SlideHandle } from './components/SlideView';
import { StoreDrawer } from './components/StoreDrawer';
import {
  CART_STORAGE_KEY,
  addToCart,
  getCartCount,
  parseStoredCart,
  removeFromCart,
  updateCartQty,
  type CartItem,
} from './utils/cartMath';
import {
  WORD_DEFAULT_TRACKING_EM,
  WORD_TIGHT_TRACKING_EM,
  computeTransitionState,
  computeViewportLayout,
  computeWordMetrics,
  detectSwipeDirection,
  getTabDirection,
  shouldAutoplayAdvance,
  wrapIndex,
  type WordMetrics,
} from './utils/sliderMath';

const DEFAULT_DESKTOP_WORD_METRICS: Record<string, WordMetrics> = {
  berry: computeWordMetrics(298, false, FRAME_W, 275),
  kiwi: computeWordMetrics(228, false, FRAME_W, 208),
  banana: computeWordMetrics(345, false, FRAME_W, 376),
  strawberry: computeWordMetrics(320, false, FRAME_W, 300),
};

function measureWordInkWidth100(word: string, trackingEm: number): number {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return 300;
  ctx.font = '700 100px Poppins, system-ui, sans-serif';
  if ('letterSpacing' in ctx) {
    (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing =
      `${trackingEm}em`;
  }
  const metrics = ctx.measureText(word);
  const ink = metrics.actualBoundingBoxLeft + metrics.actualBoundingBoxRight;
  if (Number.isFinite(ink) && ink > 0) {
    if ('letterSpacing' in ctx) {
      return ink;
    }
    return ink + Math.max(0, word.length - 1) * trackingEm * 100;
  }
  return metrics.width;
}

function loadInitialCart(): CartItem[] {
  if (typeof window === 'undefined') return [];
  try {
    return parseStoredCart(window.localStorage.getItem(CART_STORAGE_KEY));
  } catch {
    return [];
  }
}

export default function App() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [layoutVersion, setLayoutVersion] = useState(0);
  const [preReveal, setPreReveal] = useState(true);
  const [wordMetricsMap, setWordMetricsMap] = useState<Record<string, WordMetrics>>(
    DEFAULT_DESKTOP_WORD_METRICS,
  );

  // Cart & Drawers state
  const [cartItems, setCartItems] = useState<CartItem[]>(loadInitialCart);
  const [activeDrawer, setActiveDrawer] = useState<'none' | 'cart' | 'store'>('none');
  const [cartStep, setCartStep] = useState<CartDrawerStep>('cart');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);
  const slideRefs = useRef<(SlideHandle | null)[]>([]);
  const activeIndexRef = useRef(0);
  const isTransitioningRef = useRef(false);
  const isDrawerOpenRef = useRef(false);
  const rafRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const lastInteractionRef = useRef<number>(-INTERACTION_PAUSE_MS);
  const frameWidthPxRef = useRef(FRAME_W);
  const openingPlayedRef = useRef(false);
  const pointerStartRef = useRef<{ x: number; y: number } | null>(null);

  const logoRef = useRef<HTMLAnchorElement>(null);
  const tabsRef = useRef<HTMLElement>(null);
  const accountRef = useRef<HTMLDivElement>(null);
  const prevRef = useRef<HTMLButtonElement>(null);
  const orderRef = useRef<HTMLButtonElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);

  const uiRefs = useMemo(
    () => ({
      logo: logoRef,
      tabs: tabsRef,
      account: accountRef,
      prev: prevRef,
      order: orderRef,
      next: nextRef,
    }),
    [],
  );

  useEffect(() => {
    isDrawerOpenRef.current = activeDrawer !== 'none';
    if (activeDrawer !== 'none') {
      lastInteractionRef.current = performance.now();
    }
  }, [activeDrawer]);

  // Persist cart in localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
    } catch {
      // Ignore storage quota or private mode failures
    }
  }, [cartItems]);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 2600);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const applyLayoutAndMeasure = useCallback(() => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const layout = computeViewportLayout(vw, vh);

    const root = document.documentElement;
    root.style.setProperty('--u', `${layout.u}px`);
    root.style.setProperty('--fy', `${layout.fy}px`);
    root.style.setProperty('--n', `${layout.n}px`);
    frameWidthPxRef.current = FRAME_W * layout.u;

    const nextMetrics: Record<string, WordMetrics> = {};
    for (const flavour of FLAVOURS) {
      const inkDefault = measureWordInkWidth100(
        flavour.word,
        WORD_DEFAULT_TRACKING_EM,
      );
      const inkTight = measureWordInkWidth100(
        flavour.word,
        WORD_TIGHT_TRACKING_EM,
      );
      nextMetrics[flavour.id] = computeWordMetrics(
        inkDefault,
        layout.isMobile,
        layout.visibleFrameW,
        inkTight,
      );
    }
    setWordMetricsMap(nextMetrics);
    setLayoutVersion((v) => v + 1);
  }, []);

  useLayoutEffect(() => {
    applyLayoutAndMeasure();
    window.addEventListener('resize', applyLayoutAndMeasure);
    return () => {
      window.removeEventListener('resize', applyLayoutAndMeasure);
    };
  }, [applyLayoutAndMeasure]);

  useEffect(() => {
    document.body.style.backgroundColor = FLAVOURS[activeIndex].bg;
  }, [activeIndex]);

  // Opening sequence once fonts are ready, with 3s failsafe
  useEffect(() => {
    let cancelled = false;
    const activeAnimations: Animation[] = [];

    const finishReveal = () => {
      if (cancelled) return;
      setPreReveal(false);
      for (const anim of activeAnimations) {
        anim.cancel();
      }
      const uiEls = [
        logoRef.current,
        tabsRef.current,
        accountRef.current,
        prevRef.current,
        orderRef.current,
        nextRef.current,
      ];
      for (const el of uiEls) {
        if (el) {
          el.style.opacity = '';
          el.style.translate = '';
        }
      }
    };

    const failsafeTimer = window.setTimeout(finishReveal, OPENING_FAILSAFE_MS);

    const runOpening = () => {
      if (cancelled || openingPlayedRef.current) return;
      openingPlayedRef.current = true;
      applyLayoutAndMeasure();

      const berrySlide = slideRefs.current[0];
      const frameW = frameWidthPxRef.current;

      if (berrySlide) {
        for (const layer of LAYER_ORDER) {
          const el = berrySlide.getLayerElement(layer);
          if (!el || typeof el.animate !== 'function') continue;
          const startX = PARALLAX_FACTORS[layer] * frameW;
          const anim = el.animate(
            [
              { transform: `translate3d(${startX}px, 0, 0)` },
              { transform: 'translate3d(0, 0, 0)' },
            ],
            {
              duration: 900,
              delay: 0,
              easing: OPENING_EASING,
              fill: 'both',
            },
          );
          activeAnimations.push(anim);
          anim.onfinish = () => anim.cancel();
        }
      }

      const uiSequence: Array<[HTMLElement | null, number]> = [
        [logoRef.current, 250],
        [tabsRef.current, 330],
        [accountRef.current, 410],
        [prevRef.current, 490],
        [orderRef.current, 570],
        [nextRef.current, 650],
      ];

      let lastAnim: Animation | null = null;
      for (const [el, delay] of uiSequence) {
        if (!el || typeof el.animate !== 'function') continue;
        const anim = el.animate(
          [
            { opacity: 0, translate: '0 14px' },
            { opacity: 1, translate: '0 0' },
          ],
          {
            duration: 1000,
            delay,
            easing: OPENING_EASING,
            fill: 'forwards',
          },
        );
        activeAnimations.push(anim);
        lastAnim = anim;
      }

      if (lastAnim) {
        lastAnim.onfinish = () => {
          window.clearTimeout(failsafeTimer);
          finishReveal();
        };
      } else {
        window.clearTimeout(failsafeTimer);
        finishReveal();
      }
    };

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(runOpening);
    } else {
      runOpening();
    }

    return () => {
      cancelled = true;
      window.clearTimeout(failsafeTimer);
      for (const anim of activeAnimations) {
        anim.cancel();
      }
    };
  }, [applyLayoutAndMeasure]);

  const goTo = useCallback(
    (targetRaw: number, dir: 1 | -1, isUserAction: boolean) => {
      const targetIndex = wrapIndex(targetRaw, FLAVOURS.length);
      const fromIndex = activeIndexRef.current;

      if (isUserAction) {
        lastInteractionRef.current = performance.now();
      }

      if (targetIndex === fromIndex || isTransitioningRef.current) {
        return;
      }

      const slideA = slideRefs.current[fromIndex];
      const slideB = slideRefs.current[targetIndex];
      if (!slideA || !slideB) return;

      isTransitioningRef.current = true;
      activeIndexRef.current = targetIndex;
      setActiveIndex(targetIndex);

      for (let i = 0; i < FLAVOURS.length; i++) {
        const s = slideRefs.current[i];
        if (!s) continue;
        s.clearMotion();
        if (i === fromIndex) {
          s.setVisibility('active');
        } else if (i === targetIndex) {
          s.setVisibility('under');
        } else {
          s.setVisibility('hidden');
        }
      }

      const startTime = performance.now();
      const frameW = frameWidthPxRef.current;

      const step = (now: number) => {
        const state = computeTransitionState(now - startTime, dir, frameW);

        slideA.setClipPath(state.clipPath);
        for (const layer of LAYER_ORDER) {
          slideA.setLayerTranslateX(layer, state.aDriftX);
          slideB.setLayerTranslateX(layer, state.bOffsets[layer]);
        }

        if (state.done) {
          for (let i = 0; i < FLAVOURS.length; i++) {
            const s = slideRefs.current[i];
            if (!s) continue;
            s.clearMotion();
            s.setVisibility(i === targetIndex ? 'active' : 'hidden');
          }
          isTransitioningRef.current = false;
          rafRef.current = null;
          return;
        }

        rafRef.current = requestAnimationFrame(step);
      };

      const initialState = computeTransitionState(0, dir, frameW);
      slideA.setClipPath(initialState.clipPath);
      for (const layer of LAYER_ORDER) {
        slideA.setLayerTranslateX(layer, initialState.aDriftX);
        slideB.setLayerTranslateX(layer, initialState.bOffsets[layer]);
      }

      rafRef.current = requestAnimationFrame(step);
    },
    [],
  );

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const handleNext = useCallback(() => {
    goTo(activeIndexRef.current + 1, 1, true);
  }, [goTo]);

  const handlePrev = useCallback(() => {
    goTo(activeIndexRef.current - 1, -1, true);
  }, [goTo]);

  const handleSelectTab = useCallback(
    (targetIndex: number) => {
      const current = activeIndexRef.current;
      if (targetIndex === current) {
        lastInteractionRef.current = performance.now();
        return;
      }
      goTo(targetIndex, getTabDirection(current, targetIndex), true);
    },
    [goTo],
  );

  // Cart & Store handlers
  const handleAddFlavour = useCallback(
    (flavourId: FlavourId, openDrawer = false) => {
      const flavour = FLAVOURS.find((f) => f.id === flavourId);
      setCartItems((prev) => addToCart(prev, flavourId));
      lastInteractionRef.current = performance.now();
      if (flavour) {
        showToast(`Fruvia ${flavour.word} ajouté au panier`);
      }
      if (openDrawer) {
        setCartStep('cart');
        setActiveDrawer('cart');
      }
    },
    [showToast],
  );

  const handleOrderNow = useCallback(() => {
    const current = FLAVOURS[activeIndexRef.current];
    handleAddFlavour(current.id, true);
  }, [handleAddFlavour]);

  const handleOpenCart = useCallback(() => {
    lastInteractionRef.current = performance.now();
    setCartStep('cart');
    setActiveDrawer('cart');
  }, []);

  const handleOpenStore = useCallback(() => {
    lastInteractionRef.current = performance.now();
    setActiveDrawer('store');
  }, []);

  const handleCloseDrawer = useCallback(() => {
    lastInteractionRef.current = performance.now();
    setActiveDrawer('none');
  }, []);

  const handleUpdateQty = useCallback((flavourId: FlavourId, delta: number) => {
    setCartItems((prev) => updateCartQty(prev, flavourId, delta));
  }, []);

  const handleRemoveItem = useCallback((flavourId: FlavourId) => {
    setCartItems((prev) => removeFromCart(prev, flavourId));
  }, []);

  const handleCompleteOrderAndReset = useCallback(() => {
    setCartItems([]);
    setCartStep('cart');
    setActiveDrawer('none');
    lastInteractionRef.current = performance.now();
  }, []);

  // Keyboard navigation (Escape closes drawers; arrows switch flavours when closed)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isDrawerOpenRef.current) {
        e.preventDefault();
        handleCloseDrawer();
        return;
      }
      if (isDrawerOpenRef.current) return;

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        goTo(activeIndexRef.current + 1, 1, true);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goTo(activeIndexRef.current - 1, -1, true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goTo, handleCloseDrawer]);

  // Pointer swipe / drag navigation (disabled when a drawer is open)
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const onPointerDown = (e: PointerEvent) => {
      if (isDrawerOpenRef.current) return;
      if ((e.target as HTMLElement | null)?.closest('.fruvia-drawer-root')) return;
      pointerStartRef.current = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: PointerEvent) => {
      const start = pointerStartRef.current;
      pointerStartRef.current = null;
      if (!start || isDrawerOpenRef.current) return;
      const dx = e.clientX - start.x;
      const dy = e.clientY - start.y;
      const dir = detectSwipeDirection(dx, dy, SWIPE_THRESHOLD_PX);
      if (dir !== 0) {
        goTo(activeIndexRef.current + dir, dir, true);
      }
    };

    const onPointerCancel = () => {
      pointerStartRef.current = null;
    };

    stage.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerCancel);
    return () => {
      stage.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerCancel);
    };
  }, [goTo]);

  // Autoplay every 2600ms (paused whenever any drawer is open)
  useEffect(() => {
    const interval = window.setInterval(() => {
      if (isDrawerOpenRef.current) return;
      const isVisible = document.visibilityState === 'visible';
      if (
        shouldAutoplayAdvance(
          isVisible,
          isTransitioningRef.current,
          performance.now(),
          lastInteractionRef.current,
          INTERACTION_PAUSE_MS,
        )
      ) {
        goTo(activeIndexRef.current + 1, 1, false);
      }
    }, AUTOPLAY_MS);

    return () => window.clearInterval(interval);
  }, [goTo]);

  const currentFlavour = FLAVOURS[activeIndex];
  const cartCount = getCartCount(cartItems);

  return (
    <main
      ref={stageRef}
      className="fruvia-stage"
      data-active-flavour={currentFlavour.id}
      aria-label="Vitrine de smoothies Fruvia"
    >
      {FLAVOURS.map((flavour, index) => (
        <SlideView
          key={flavour.id}
          ref={(handle) => {
            slideRefs.current[index] = handle;
          }}
          flavour={flavour}
          wordMetrics={wordMetricsMap[flavour.id] ?? DEFAULT_DESKTOP_WORD_METRICS[flavour.id]}
          initialMode={index === 0 ? 'active' : 'hidden'}
        />
      ))}

      <HeroUI
        flavours={FLAVOURS}
        activeIndex={activeIndex}
        cartCount={cartCount}
        uiRefs={uiRefs}
        preReveal={preReveal}
        layoutVersion={layoutVersion}
        onSelectTab={handleSelectTab}
        onPrev={handlePrev}
        onNext={handleNext}
        onOrderNow={handleOrderNow}
        onOpenCart={handleOpenCart}
        onOpenStore={handleOpenStore}
      />

      <CartDrawer
        isOpen={activeDrawer === 'cart'}
        step={cartStep}
        items={cartItems}
        flavours={FLAVOURS}
        currentFlavour={currentFlavour}
        onClose={handleCloseDrawer}
        onStepChange={setCartStep}
        onAddFlavour={(id) => handleAddFlavour(id, false)}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onOpenStore={handleOpenStore}
        onCompleteOrderAndReset={handleCompleteOrderAndReset}
      />

      <StoreDrawer
        isOpen={activeDrawer === 'store'}
        currentFlavour={currentFlavour}
        onClose={handleCloseDrawer}
        onOrderCurrentFlavour={handleOrderNow}
      />

      {toastMessage && (
        <div className="fruvia-toast" role="status" aria-live="polite">
          {toastMessage}
        </div>
      )}
    </main>
  );
}
