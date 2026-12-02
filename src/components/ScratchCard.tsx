import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Eye, RefreshCw } from 'lucide-react';
import type { SeedPlace } from '@/lib/seedPlaces';
import { pickIndex } from '@/lib/pick';
import PlacesList from '@/components/PlacesList';

/** Share of the coating that must be scratched off before the rest clears by itself. */
export const REVEAL_AT = 0.5;
const BRUSH_CSS_PX = 34;

/** One context setting everywhere: the coverage check reads pixels often. */
const ctxOf = (c: HTMLCanvasElement) => c.getContext('2d', { willReadFrequently: true });

interface ScratchCardProps {
  options: SeedPlace[];
  /** Called once when the card is revealed (by scratching or the Reveal button). */
  onResult: (place: SeedPlace) => void;
  /** Called whenever a fresh card is dealt, so the page can clear the previous result. */
  onDeal: () => void;
  rich?: boolean;
  /** When set, no card is dealt yet and this text is shown (e.g. while closures load). */
  blockedLabel?: string;
}

/**
 * Scratch card alternative to the wheel. The place is picked fairly from the same filtered list
 * when the card is dealt; scratching only reveals it. A new card is dealt whenever the filters,
 * mode or closures change, so the card always matches what's on screen.
 *
 * Accessibility: scratching needs a pointer, so a Reveal button does the same. The hidden place is
 * hidden from screen readers until revealed; the page's live region then announces it.
 */
export default function ScratchCard({ options, onResult, onDeal, rich = false, blockedLabel }: ScratchCardProps) {
  const [picked, setPicked] = useState<SeedPlace | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [dealCount, setDealCount] = useState(0);
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const scratching = useRef(false);
  const last = useRef<{ x: number; y: number } | null>(null);
  const strokes = useRef(0);

  // Keep the latest callbacks without re-dealing when the parent re-renders.
  const onResultRef = useRef(onResult);
  const onDealRef = useRef(onDeal);
  onResultRef.current = onResult;
  onDealRef.current = onDeal;

  const n = options.length;
  const blocked = !!blockedLabel;

  // Deal a card whenever the places in play change, or when asked for a new one.
  useEffect(() => {
    setRevealed(false);
    if (blocked || options.length === 0) {
      setPicked(null);
      return;
    }
    setPicked(options[pickIndex(options.length)]);
    onDealRef.current();
  }, [options, blocked, dealCount]);

  const reveal = useCallback(() => {
    if (!picked || revealed) return;
    scratching.current = false;
    setRevealed(true);
    onResultRef.current(picked);
  }, [picked, revealed]);

  // Paint the coating for each new card, and again if the card changes size.
  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap || !picked || revealed) return;
    const paint = () => {
      const { width, height } = wrap.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      const ctx = ctxOf(canvas);
      if (ctx) paintCoating(ctx, canvas.width, canvas.height, dpr, rich);
      strokes.current = 0;
    };
    paint();
    const ro = new ResizeObserver(paint);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [picked, revealed, rich]);

  function pointFrom(e: React.PointerEvent<HTMLCanvasElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    const dpr = e.currentTarget.width / r.width;
    return { x: (e.clientX - r.left) * dpr, y: (e.clientY - r.top) * dpr, dpr };
  }

  function scratchTo(e: React.PointerEvent<HTMLCanvasElement>) {
    const ctx = ctxOf(e.currentTarget);
    if (!ctx) return;
    const p = pointFrom(e);
    const from = last.current ?? p;
    ctx.globalCompositeOperation = 'destination-out';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = BRUSH_CSS_PX * p.dpr;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(p.x + 0.01, p.y);
    ctx.stroke();
    ctx.globalCompositeOperation = 'source-over';
    last.current = p;
    strokes.current += 1;
    if (strokes.current % 6 === 0 && clearedShare(e.currentTarget) >= REVEAL_AT) reveal();
  }

  function endScratch(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!scratching.current) return;
    scratching.current = false;
    last.current = null;
    if (clearedShare(e.currentTarget) >= REVEAL_AT) reveal();
  }

  const coatingWord = rich ? 'gold' : 'silver';

  return (
    <section aria-label="Scratch card" className="w-full max-w-[320px] mx-auto">
      <p className="text-sm text-center text-stone-600 dark:text-stone-400 mb-2">
        {revealed ? 'Revealed! Deal another card for a new pick.' : `Scratch the ${coatingWord} panel with your finger, or press Reveal.`}
      </p>

      <div ref={wrapRef} className={`scratch-card relative aspect-[3/2] rounded-2xl overflow-hidden shadow-lg ${rich ? 'rich-wheel border-4' : 'border-4 border-white dark:border-stone-700'}`}>
        {/* The card face under the coating. Hidden from screen readers until revealed. */}
        <div
          aria-hidden={!revealed}
          className="scratch-face absolute inset-0 flex flex-col items-center justify-center text-center p-4 bg-white dark:bg-stone-900"
        >
          {picked ? (
            <>
              <p className="text-xs uppercase tracking-wide text-stone-500 dark:text-stone-400">{rich ? "Today's indulgence" : "Today's pick"}</p>
              <p className="text-xl font-bold mt-1 leading-tight">{picked.name}</p>
              <p className="text-sm text-stone-600 dark:text-stone-400 mt-1">{[picked.cuisine, picked.zone].filter(Boolean).join(' · ')}</p>
            </>
          ) : (
            <p className="text-[15px] text-stone-600 dark:text-stone-300">
              {blockedLabel ?? 'Nothing matches these filters. Loosen one and try again.'}
            </p>
          )}
        </div>

        {picked && (
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            // Fade only when revealing; a new card's coating must appear instantly, or the next place shows through.
            className={`absolute inset-0 w-full h-full cursor-pointer ${revealed ? 'opacity-0 pointer-events-none transition-opacity duration-500' : 'opacity-100'}`}
            style={{ touchAction: 'none' }}
            onPointerDown={(e) => {
              if (revealed) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              scratching.current = true;
              last.current = null;
              scratchTo(e);
            }}
            onPointerMove={(e) => {
              if (scratching.current) scratchTo(e);
            }}
            onPointerUp={endScratch}
            onPointerCancel={endScratch}
          />
        )}
      </div>

      {n > 0 && !blocked && <p className="text-xs text-center text-stone-500 dark:text-stone-400 mt-2">Dealt at random from {n === 1 ? '1 place' : `${n} places`}.</p>}

      {revealed ? (
        <button type="button" onClick={() => setDealCount((c) => c + 1)} className="btn-primary w-full mt-4">
          <RefreshCw className="w-5 h-5" aria-hidden="true" /> Deal a new card
        </button>
      ) : (
        <button type="button" onClick={reveal} disabled={!picked} className="btn-primary w-full mt-4">
          <Eye className="w-5 h-5" aria-hidden="true" /> {blockedLabel ?? 'Reveal'}
        </button>
      )}

      <PlacesList options={options} />
    </section>
  );
}

/** Metallic coating: silver normally, gold with diamond glints in "I'm rich" mode. */
function paintCoating(ctx: CanvasRenderingContext2D, w: number, h: number, dpr: number, rich: boolean) {
  ctx.globalCompositeOperation = 'source-over';
  ctx.clearRect(0, 0, w, h);
  const g = ctx.createLinearGradient(0, 0, w, h);
  const stops = rich
    ? ['#8a6508', '#d4a017', '#f5d06f', '#fff6d5', '#e3b23c', '#b8860b']
    : ['#a8a29e', '#d6d3d1', '#f5f5f4', '#e7e5e4', '#c4c0bc', '#a8a29e'];
  stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Fine speckle for a foil texture (fixed pattern so every card looks the same).
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect(rnd() * w, rnd() * h, 1.5 * dpr, 1.5 * dpr);
  }

  if (rich) {
    // Diamond glints.
    for (let i = 0; i < 14; i++) {
      const x = rnd() * w;
      const y = rnd() * h;
      const s = (4 + rnd() * 6) * dpr;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(223,244,255,0.9)' : 'rgba(255,255,255,0.75)';
      ctx.beginPath();
      ctx.moveTo(x, y - s);
      ctx.lineTo(x + s * 0.6, y);
      ctx.lineTo(x, y + s);
      ctx.lineTo(x - s * 0.6, y);
      ctx.closePath();
      ctx.fill();
    }
  }

  ctx.fillStyle = rich ? '#1a1405' : '#292524';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 ${22 * dpr}px ui-sans-serif, system-ui, sans-serif`;
  ctx.fillText('Scratch to reveal', w / 2, h / 2 - 10 * dpr);
  ctx.font = `500 ${14 * dpr}px ui-sans-serif, system-ui, sans-serif`;
  ctx.fillText(rich ? 'Your indulgence awaits' : "Where you're eating today", w / 2, h / 2 + 18 * dpr);
}

/** Share of the coating already scratched away, sampled on a grid to stay fast. */
function clearedShare(canvas: HTMLCanvasElement): number {
  const ctx = ctxOf(canvas);
  if (!ctx || canvas.width === 0 || canvas.height === 0) return 0;
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const step = 12;
  let clear = 0;
  let total = 0;
  for (let y = 0; y < canvas.height; y += step) {
    for (let x = 0; x < canvas.width; x += step) {
      total += 1;
      if (data[(y * canvas.width + x) * 4 + 3] < 128) clear += 1;
    }
  }
  return total ? clear / total : 0;
}
