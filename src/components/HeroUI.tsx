import { useCallback, useEffect, useLayoutEffect, useRef, type RefObject } from 'react';
import type { FlavourSpec } from '../data/flavours';

export interface HeroUIRefs {
  logo: RefObject<HTMLAnchorElement | null>;
  tabs: RefObject<HTMLElement | null>;
  account: RefObject<HTMLDivElement | null>;
  prev: RefObject<HTMLButtonElement | null>;
  order: RefObject<HTMLButtonElement | null>;
  next: RefObject<HTMLButtonElement | null>;
}

interface HeroUIProps {
  flavours: readonly FlavourSpec[];
  activeIndex: number;
  cartCount: number;
  uiRefs: HeroUIRefs;
  preReveal: boolean;
  layoutVersion: number;
  onSelectTab: (index: number) => void;
  onPrev: () => void;
  onNext: () => void;
  onOrderNow: () => void;
  onOpenCart: () => void;
  onOpenStore: () => void;
}

export function HeroUI({
  flavours,
  activeIndex,
  cartCount,
  uiRefs,
  preReveal,
  layoutVersion,
  onSelectTab,
  onPrev,
  onNext,
  onOrderNow,
  onOpenCart,
  onOpenStore,
}: HeroUIProps) {
  const tabButtonRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const underlineRef = useRef<HTMLDivElement>(null);
  const hasPositionedRef = useRef(false);

  const syncUnderline = useCallback(
    (animate: boolean) => {
      const bar = underlineRef.current;
      const activeBtn = tabButtonRefs.current[activeIndex];
      if (!bar || !activeBtn) return;

      const x = activeBtn.offsetLeft;
      const w = activeBtn.offsetWidth;

      if (animate) {
        bar.classList.add('is-animated');
      } else {
        bar.classList.remove('is-animated');
      }

      bar.style.transform = `translateX(${x}px)`;
      bar.style.width = `${w}px`;
    },
    [activeIndex],
  );

  useLayoutEffect(() => {
    syncUnderline(false);
  }, [layoutVersion, syncUnderline]);

  useEffect(() => {
    if (!hasPositionedRef.current) {
      hasPositionedRef.current = true;
      syncUnderline(false);
      return;
    }
    syncUnderline(true);
  }, [activeIndex, syncUnderline]);

  const revealClass = preReveal ? 'fruvia-ui-reveal is-pre-reveal' : 'fruvia-ui-reveal';

  return (
    <div className="fruvia-ui">
      <header className="fruvia-header">
        <a
          ref={uiRefs.logo}
          href="#"
          className={`fruvia-logo ${revealClass}`}
          onClick={(e) => {
            e.preventDefault();
            onSelectTab(0);
          }}
        >
          Fruvia
        </a>

        <nav
          ref={uiRefs.tabs}
          className={`fruvia-tabs ${revealClass}`}
          aria-label="Saveurs de smoothies"
        >
          {flavours.map((flavour, index) => (
            <button
              key={flavour.id}
              ref={(el) => {
                tabButtonRefs.current[index] = el;
              }}
              type="button"
              className="fruvia-tab"
              aria-current={index === activeIndex ? 'true' : undefined}
              onClick={() => onSelectTab(index)}
            >
              {flavour.word}
            </button>
          ))}
          <div ref={underlineRef} className="fruvia-tab-underline" aria-hidden="true" />
        </nav>

        <div ref={uiRefs.account} className={`fruvia-account ${revealClass}`}>
          <button
            type="button"
            className="fruvia-text-shadow"
            onClick={onOpenStore}
          >
            Magasin
          </button>
          <span className="fruvia-account-sep" aria-hidden="true">
            |
          </span>
          <button
            type="button"
            className="fruvia-text-shadow"
            onClick={onOpenCart}
            aria-label={`Panier (${cartCount} article${cartCount > 1 ? 's' : ''})`}
          >
            Panier ({cartCount})
          </button>
        </div>
      </header>

      <button
        ref={uiRefs.prev}
        type="button"
        className={`fruvia-arrow fruvia-arrow-prev ${revealClass}`}
        aria-label="Saveur précédente"
        onClick={onPrev}
      >
        <svg viewBox="0 0 28 28" fill="none" aria-hidden="true">
          <path
            d="M24 14H4 M12 6l-8 8 8 8"
            stroke="#FFFFFF"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      <button
        ref={uiRefs.order}
        type="button"
        className={`fruvia-order ${revealClass}`}
        onClick={onOrderNow}
      >
        COMMANDER
      </button>

      <button
        ref={uiRefs.next}
        type="button"
        className={`fruvia-arrow fruvia-arrow-next ${revealClass}`}
        aria-label="Saveur suivante"
        onClick={onNext}
      >
        <svg viewBox="0 0 28 28" fill="none" aria-hidden="true">
          <path
            d="M4 14h20 M16 6l8 8-8 8"
            stroke="#FFFFFF"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
    </div>
  );
}
