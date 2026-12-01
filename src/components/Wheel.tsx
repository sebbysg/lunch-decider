import { useState } from 'react';
import { RotateCw } from 'lucide-react';
import type { SeedPlace } from '../lib/seedPlaces';

const COLORS = ['#fcd34d', '#fdba74', '#fda4af', '#bef264', '#fde047', '#fb923c', '#fbbf24', '#5eead4', '#fecdd3', '#fef08a'];
const SPIN_MS = 4000;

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

export default function Wheel({ options, onResult }: { options: SeedPlace[]; onResult: (place: SeedPlace) => void }) {
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);

  const n = options.length;
  const seg = 360 / n;

  function spin() {
    if (spinning || n === 0) return;
    const idx = Math.floor(Math.random() * n);
    const current = ((rotation % 360) + 360) % 360;
    const target = ((-((idx + 0.5) * seg)) % 360 + 360) % 360;
    const delta = (target - current + 360) % 360;
    setSpinning(true);
    setRotation(rotation + 5 * 360 + delta);
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.setTimeout(
      () => {
        setSpinning(false);
        onResult(options[idx]);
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
          <div className="rounded-full border-8 border-white dark:border-stone-700 shadow-lg overflow-hidden">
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
                    <path d={wedge(50, 50, 50, a0, a1)} fill={COLORS[i % COLORS.length]} stroke="#fff" strokeWidth="0.4" />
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
                  </g>
                );
              })}
            </svg>
          </div>
        )}
        <div className="absolute left-1/2 -top-1.5 -translate-x-1/2 z-10" aria-hidden="true">
          <svg width="22" height="16" viewBox="0 0 22 16">
            <path d="M0 0 H22 L11 16 Z" fill="#1c1917" />
          </svg>
        </div>
        {n > 0 && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="w-16 h-16 rounded-full bg-white dark:bg-stone-800 dark:text-stone-100 shadow flex flex-col items-center justify-center">
              <span className="font-bold text-lg leading-none">{n}</span>
              <span className="text-[10px] uppercase tracking-wide text-stone-500">{n === 1 ? 'spot' : 'spots'}</span>
            </div>
          </div>
        )}
      </div>
      <button onClick={spin} disabled={spinning || n === 0} className="btn-primary w-full mt-5">
        <RotateCw className={`w-5 h-5${spinning ? ' animate-spin' : ''}`} aria-hidden="true" />
        {spinning ? 'Spinning…' : 'Spin the wheel'}
      </button>
    </div>
  );
}
