import { forwardRef, useImperativeHandle, useRef, type CSSProperties } from 'react';
import {
  FLOOR_SHADOWS,
  type FlavourSpec,
  type FruitPieceSpec,
  type LayerName,
} from '../data/flavours';
import { computeCrop, type WordMetrics } from '../utils/sliderMath';

export interface SlideHandle {
  setVisibility: (mode: 'active' | 'under' | 'hidden') => void;
  setClipPath: (value: string) => void;
  setLayerTranslateX: (layer: LayerName, px: number) => void;
  clearMotion: () => void;
  getLayerElement: (layer: LayerName) => HTMLDivElement | null;
}

interface SlideViewProps {
  flavour: FlavourSpec;
  wordMetrics: WordMetrics;
  initialMode: 'active' | 'under' | 'hidden';
}

function cropStyle(
  sheetUrl: string,
  box: readonly [number, number, number, number],
  targetWidth: number,
): CSSProperties {
  const crop = computeCrop(box, targetWidth);
  return {
    backgroundImage: `url("${sheetUrl}")`,
    backgroundSize: `calc(${crop.bgW} * var(--u)) calc(${crop.bgH} * var(--u))`,
    backgroundPosition: `calc(${crop.bgX} * var(--u)) calc(${crop.bgY} * var(--u))`,
  };
}

function FruitPiece({
  flavour,
  piece,
}: {
  flavour: FlavourSpec;
  piece: FruitPieceSpec;
}) {
  const box = flavour.items[piece.item];
  const crop = computeCrop(box, piece.w);
  const innerStyle = {
    ...cropStyle(flavour.sheetUrl, box, piece.w),
    '--rot': `${piece.rot}deg`,
    '--rot-a': `${piece.rot - 3}deg`,
    '--rot-b': `${piece.rot + 3}deg`,
    animationDuration: `${piece.bobDuration}s`,
    animationDelay: `${piece.bobDelay}s`,
  } as CSSProperties;

  return (
    <div
      className={`fruvia-piece-outer${piece.mirror ? ' is-mirrored' : ''}`}
      style={{
        left: `calc(${piece.x} * var(--u))`,
        top: `calc(${piece.y} * var(--u))`,
        width: `calc(${crop.w} * var(--u))`,
        height: `calc(${crop.h} * var(--u))`,
      }}
    >
      <div className="fruvia-piece-inner" style={innerStyle} />
    </div>
  );
}

export const SlideView = forwardRef<SlideHandle, SlideViewProps>(
  function SlideView({ flavour, wordMetrics, initialMode }, ref) {
    const sectionRef = useRef<HTMLElement>(null);
    const wordLayerRef = useRef<HTMLDivElement>(null);
    const shadowLayerRef = useRef<HTMLDivElement>(null);
    const bottleLayerRef = useRef<HTMLDivElement>(null);
    const fruitLayerRef = useRef<HTMLDivElement>(null);
    const cornerLayerRef = useRef<HTMLDivElement>(null);

    const getLayer = (layer: LayerName): HTMLDivElement | null => {
      switch (layer) {
        case 'word':
          return wordLayerRef.current;
        case 'shadow':
          return shadowLayerRef.current;
        case 'bottle':
          return bottleLayerRef.current;
        case 'fruit':
          return fruitLayerRef.current;
        case 'corner':
          return cornerLayerRef.current;
      }
    };

    useImperativeHandle(
      ref,
      () => ({
        setVisibility(mode) {
          const el = sectionRef.current;
          if (!el) return;
          el.classList.toggle('is-active', mode === 'active');
          el.classList.toggle('is-under', mode === 'under');
          el.setAttribute('aria-hidden', mode === 'hidden' ? 'true' : 'false');
        },
        setClipPath(value) {
          const el = sectionRef.current;
          if (!el) return;
          el.style.clipPath = value;
        },
        setLayerTranslateX(layer, px) {
          const el = getLayer(layer);
          if (!el) return;
          el.style.transform = px === 0 ? '' : `translate3d(${px}px, 0, 0)`;
        },
        clearMotion() {
          const el = sectionRef.current;
          if (el) {
            el.style.clipPath = '';
          }
          wordLayerRef.current?.style.setProperty('transform', '');
          shadowLayerRef.current?.style.setProperty('transform', '');
          bottleLayerRef.current?.style.setProperty('transform', '');
          fruitLayerRef.current?.style.setProperty('transform', '');
          cornerLayerRef.current?.style.setProperty('transform', '');
        },
        getLayerElement(layer) {
          return getLayer(layer);
        },
      }),
      [],
    );

    const bottleBox = flavour.items[0];
    const bottleCrop = computeCrop(bottleBox, flavour.bottle.w);
    const sharpPieces = flavour.pieces.filter((p) => p.layer === 'fruit');
    const cornerPieces = flavour.pieces.filter((p) => p.layer === 'corner');

    const wordStyle = {
      '--word-size': `${wordMetrics.fontSize}`,
      '--word-top': `${wordMetrics.top}`,
      '--word-track': `${wordMetrics.letterSpacingEm}em`,
    } as CSSProperties;

    const initialClass =
      initialMode === 'active'
        ? 'fruvia-slide is-active'
        : initialMode === 'under'
          ? 'fruvia-slide is-under'
          : 'fruvia-slide';

    return (
      <section
        ref={sectionRef}
        className={initialClass}
        style={{ backgroundColor: flavour.bg }}
        data-flavour={flavour.id}
        aria-label={`Smoothie ${flavour.word}`}
        aria-hidden={initialMode === 'hidden' ? 'true' : 'false'}
      >
        <div className="fruvia-frame">
          <div ref={wordLayerRef} className="fruvia-layer">
            <h1 className="fruvia-word" style={wordStyle}>
              {flavour.word}
            </h1>
          </div>

          <div ref={shadowLayerRef} className="fruvia-layer">
            {FLOOR_SHADOWS.map((shadow) => (
              <div
                key={shadow.id}
                className="fruvia-shadow"
                style={{
                  left: `calc(${shadow.cx - shadow.w / 2} * var(--u))`,
                  top: `calc(${shadow.cy - shadow.h / 2} * var(--u))`,
                  width: `calc(${shadow.w} * var(--u))`,
                  height: `calc(${shadow.h} * var(--u))`,
                }}
              />
            ))}
          </div>

          <div ref={bottleLayerRef} className="fruvia-layer">
            <div
              className="fruvia-bottle"
              role="img"
              aria-label={`Bouteille de smoothie Fruvia ${flavour.word}`}
              style={{
                left: `calc(${flavour.bottle.x} * var(--u))`,
                top: `calc(${flavour.bottle.y} * var(--u))`,
                width: `calc(${bottleCrop.w} * var(--u))`,
                height: `calc(${bottleCrop.h} * var(--u))`,
                ...cropStyle(flavour.sheetUrl, bottleBox, flavour.bottle.w),
              }}
            />
          </div>

          <div ref={fruitLayerRef} className="fruvia-layer">
            {sharpPieces.map((piece) => (
              <FruitPiece key={piece.id} flavour={flavour} piece={piece} />
            ))}
          </div>

          <div ref={cornerLayerRef} className="fruvia-layer fruvia-layer-corner">
            {cornerPieces.map((piece) => (
              <FruitPiece key={piece.id} flavour={flavour} piece={piece} />
            ))}
          </div>
        </div>
      </section>
    );
  },
);
