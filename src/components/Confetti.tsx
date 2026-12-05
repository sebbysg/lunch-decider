import { useEffect, useRef } from 'react';

const COLORS = ['#f43f5e', '#f59e0b', '#22c55e', '#3b82f6', '#a855f7', '#fde047', '#fb923c'];
/** "I'm rich": golds and diamond whites. */
const RICH_COLORS = ['#f5d06f', '#d4a017', '#fff6d5', '#e8eef7', '#cfefff', '#c9a227'];
const DURATION_MS = 2600;
const PIECES = 140;

interface Piece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  angle: number;
  spin: number;
  wobble: number;
}

/**
 * One burst of confetti over the whole screen. Mount it with a new `key` to fire again.
 * Decorative only: hidden from screen readers, ignores taps, and skipped entirely when the
 * phone asks for reduced motion.
 */
export default function Confetti({ rich = false, onDone }: { rich?: boolean; onDone?: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      onDoneRef.current?.();
      return;
    }

    const dpr = window.devicePixelRatio || 1;
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.scale(dpr, dpr);

    const palette = rich ? RICH_COLORS : COLORS;
    // Two cannons, one from each lower corner, aimed up and inwards.
    const pieces: Piece[] = Array.from({ length: PIECES }, (_, i) => {
      const left = i % 2 === 0;
      const angle = (left ? -60 : -120) + (Math.random() - 0.5) * 40;
      const speed = 9 + Math.random() * 9;
      const rad = (angle * Math.PI) / 180;
      return {
        x: left ? 0 : w,
        y: h * 0.75,
        vx: Math.cos(rad) * speed,
        vy: Math.sin(rad) * speed,
        size: 6 + Math.random() * 6,
        color: palette[i % palette.length],
        angle: Math.random() * Math.PI,
        spin: (Math.random() - 0.5) * 0.3,
        wobble: Math.random() * Math.PI * 2,
      };
    });

    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = now - start;
      ctx.clearRect(0, 0, w, h);
      // Fade out over the last 600 ms.
      ctx.globalAlpha = Math.max(0, Math.min(1, (DURATION_MS - t) / 600));
      for (const p of pieces) {
        p.vy += 0.28; // gravity
        p.vx *= 0.985; // air drag
        p.vy *= 0.985;
        p.wobble += 0.12;
        p.x += p.vx + Math.sin(p.wobble) * 0.6;
        p.y += p.vy;
        p.angle += p.spin;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        ctx.fillStyle = p.color;
        // Flutter: the strip's width shrinks and grows as it turns over.
        ctx.fillRect(-p.size / 2, (-p.size / 4) * Math.abs(Math.cos(p.wobble)), p.size, (p.size / 2) * Math.abs(Math.cos(p.wobble)) + 1);
        ctx.restore();
      }
      if (t < DURATION_MS) frame = requestAnimationFrame(tick);
      else onDoneRef.current?.();
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [rich]);

  return <canvas ref={canvasRef} aria-hidden="true" className="fixed inset-0 w-full h-full pointer-events-none z-50" />;
}
