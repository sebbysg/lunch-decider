import { useEffect, useRef, useState } from 'react';
import { RotateCw } from 'lucide-react';
import type { SeedPlace } from '@/lib/seedPlaces';
import { pickIndex } from '@/lib/pick';
import PlacesList from '@/components/PlacesList';

const COLORS = ['#fcd34d', '#fdba74', '#fda4af', '#bef264', '#fde047', '#fb923c', '#fbbf24', '#5eead4', '#fecdd3', '#fef08a'];
/** "I'm rich" palette: alternating golds and diamond whites/ice blues. */
const RICH_COLORS = ['#f5d06f', '#e8eef7', '#d4a017', '#cfefff', '#fbe7a1', '#f8fbff', '#c9a227', '#dff4ff'];
const SPIN_MS = 4000;
/**
 * Above this many wedges the labels are too narrow to read and pile up near the centre
 * (at 25 wedges each is 14.4°, about 3.8 units wide where labels start, vs a 3.1-unit font).
 * The full list is always available below the wheel instead.
 */
export const MAX_LABELLED = 24;

function polar(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = (angleDeg * Math.PI) / 180;
  return { x: cx + r * Math.sin(rad), y: cy - r * Math.cos(rad) };
}

function wedge(cx: number, cy: number, r: number, a0: number, a1: number) {
  const p0 = polar(cx, cy, r, a0);
  const p1 = polar(cx, cy, r, a1);
  const large = a1 - a0 > 180 ? 1 : 0;
  return `M ${cx} ${cy} L ${p0.x.toFixed(2)} ${p0.y.toFixed(2)} A ${r} ${r} 0 ${large} 1 ${p1.x.toFixed(2)} ${p1.y.toFixed(2)} Z`;
}

interface WheelProps {
  options: SeedPlace[];
  onResult: (place: SeedPlace) => void;
  /** Called when a spin starts and ends, so the page can lock the filters meanwhile. */
  onSpinningChange?: (spinning: boolean) => void;
  /** When set, the wheel cannot be spun and its centre shows this text (e.g. while data loads). */
  blockedLabel?: string;
  /** Gold-and-diamond styling for "I'm rich" mode. */
  rich?: boolean;
  /** The current pick, shown in the middle of the wheel; null before the first spin or after filters change. */
  picked?: SeedPlace | null;
}

export default function Wheel({ options, onResult, onSpinningChange, blockedLabel, rich = false, picked = null }: WheelProps) {
  const palette = rich ? RICH_COLORS : COLORS;
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const timer = useRef<number | null>(null);

  // Cancel a pending result if the wheel leaves the page mid-spin.
  useEffect(() => () => {
    if (timer.current !== null) window.clearTimeout(timer.current);
  }, []);

  const n = options.length;
  const seg = 360 / n;
  const showLabels = n <= MAX_LABELLED;
  const disabled = spinning || n === 0 || !!blockedLabel;
  // Show the pick in the middle only once the wheel has stopped.
  const shownPick = !spinning && picked ? picked : null;

  function spin() {
    if (spinning || n === 0 || blockedLabel) return;
    const idx = pickIndex(n);
    // Snapshot the winner now; the page locks the filters until the spin ends.
    const winner = options[idx];
    const current = ((rotation % 360) + 360) % 360;
    const target = ((-((idx + 0.5) * seg)) % 360 + 360) % 360;
    const delta = (target - current + 360) % 360;
    setSpinning(true);
    onSpinningChange?.(true);
    setRotation(rotation + 5 * 360 + delta);
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    timer.current = window.setTimeout(
      () => {
        timer.current = null;
        setSpinning(false);
        onSpinningChange?.(false);
        onResult(winner);
      },
      reduceMotion ? 250 : SPIN_MS + 150
    );
  }

  return (
    <div className="w-full max-w-[320px] mx-auto">
      <div className="relative">
        {n === 0 ? (
          <div className="card aspect-square flex items-center justify-center p-6 text-center text-stone-600 dark:text-stone-300 text-[15px]">
            Nothing matches these filters. Loosen one and try again.
          </div>
        ) : (
          // The whole wheel is the spin button, so nobody has to scroll to find one.
          <button
            type="button"
            onClick={spin}
            disabled={disabled}
            aria-label={
              blockedLabel ??
              (spinning
                ? 'Spinning'
                : `${shownPick ? `Picked ${shownPick.name}. Spin again` : 'Tap to spin'}, ${n} ${n === 1 ? 'spot' : 'spots'} on the wheel`)
            }
            className={`wheel-button block w-full rounded-full border-8 shadow-lg overflow-hidden disabled:cursor-default ${rich ? 'rich-wheel' : 'border-white dark:border-stone-700'}`}
          >
            <svg
              viewBox="0 0 100 100"
              className="block w-full h-auto"
              style={{
                transform: `rotate(${rotation}deg)`,
                transition: spinning ? `transform ${SPIN_MS}ms cubic-bezier(0.15, 0.9, 0.25, 1)` : 'none',
              }}
              aria-hidden="true"
            >
              {options.map((p, i) => {
                const a0 = i * seg;
                const a1 = (i + 1) * seg;
                const mid = (a0 + a1) / 2;
                const flip = mid > 180;
                const anchor = polar(50, 50, flip ? 46 : 15, mid);
                const label = p.name.length > 16 ? `${p.name.slice(0, 15)}…` : p.name;
                return (
                  <g key={p.csvId}>
                    {n === 1 ? (
                      // An SVG arc whose start and end points coincide is not drawn, so a lone option is a full circle.
                      <circle cx="50" cy="50" r="50" fill={palette[0]} />
                    ) : (
                      <path d={wedge(50, 50, 50, a0, a1)} fill={palette[i % palette.length]} stroke={rich ? '#b8860b' : '#fff'} strokeWidth="0.4" />
                    )}
                    {showLabels && (
                      <text
                        transform={`rotate(${flip ? mid + 90 : mid - 90} ${anchor.x.toFixed(2)} ${anchor.y.toFixed(2)})`}
                        x={anchor.x.toFixed(2)}
                        y={anchor.y.toFixed(2)}
                        textAnchor={flip ? 'end' : 'start'}
                        dominantBaseline="middle"
                        fontSize="3.1"
                        fontWeight="600"
                        fill="#44403c"
                        style={{ paintOrder: 'stroke' }}
                        stroke="#fff"
                        strokeWidth="0.35"
                        className="dark:[paint-order:stroke] dark:[stroke:#1c1917]"
                      >
                        {label}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </button>
        )}
        <div className="absolute left-1/2 -top-1.5 -translate-x-1/2 z-10" aria-hidden="true">
          <svg width="22" height="16" viewBox="0 0 22 16">
            <path d="M0 0 H22 L11 16 Z" fill={rich ? '#f5d06f' : '#1c1917'} stroke={rich ? '#7a5a00' : 'none'} />
          </svg>
        </div>
        {n > 0 && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none" aria-hidden="true">
            {shownPick ? (
              <div className={`wheel-hub w-[55%] aspect-square rounded-full shadow-lg flex flex-col items-center justify-center text-center px-3 ${rich ? 'rich-hub' : 'bg-white dark:bg-stone-800 dark:text-stone-100'}`}>
                <span className="text-[10px] uppercase tracking-wide text-stone-500 dark:text-stone-400">{rich ? "Today's indulgence" : "Today's pick"}</span>
                <span className="font-bold text-[15px] leading-tight mt-1 line-clamp-3">{shownPick.name}</span>
              </div>
            ) : (
              <div className={`wheel-hub w-24 h-24 rounded-full shadow-lg flex flex-col items-center justify-center text-center px-2 ${rich ? 'rich-hub' : 'bg-white dark:bg-stone-800 dark:text-stone-100'}${disabled ? '' : ' wheel-hub-ready'}`}>
                {spinning ? (
                  <span className="font-bold text-sm leading-tight">Spinning…</span>
                ) : blockedLabel ? (
                  <span className="text-[11px] leading-tight text-stone-600 dark:text-stone-300">{blockedLabel}</span>
                ) : (
                  <>
                    <span className="font-bold text-[15px] leading-tight">Tap to spin</span>
                    <span className="text-[10px] uppercase tracking-wide text-stone-500 dark:text-stone-400 mt-1">
                      {n} {n === 1 ? 'spot' : 'spots'}
                    </span>
                  </>
                )}
              </div>
            )}
          </div>
        )}
      </div>
      {shownPick && (
        <button type="button" onClick={spin} disabled={disabled} className="btn-primary w-full mt-5">
          <RotateCw className="w-5 h-5" aria-hidden="true" /> Spin again?
        </button>
      )}
      <PlacesList options={options} verb={showLabels ? 'List' : 'Show'} />
    </div>
  );
}
