import { useEffect, useRef } from 'react';

const COLOURS = ['#5a2a55', '#c9973f', '#e8b04a', '#b83fa8', '#f06bb0', '#7c3aed', '#ffffff'];
const DURATION = 2800;

type Piece = { x: number; y: number; vx: number; vy: number; w: number; h: number; spin: number; angle: number; colour: string; round: boolean };

/**
 * A short burst of confetti in the church colours, drawn on a canvas over the page. It ignores clicks,
 * screen readers skip it, and it doesn't play for people who have asked their device for less motion.
 */
export function Confetti({ onDone }: { onDone?: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const doneRef = useRef(onDone);
  useEffect(() => { doneRef.current = onDone; }, [onDone]);

  useEffect(() => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const el = canvas.current;
    const ctx = el?.getContext?.('2d');
    if (reduce || !el || !ctx) { doneRef.current?.(); return; }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = window.innerWidth;
    const H = window.innerHeight;
    el.width = W * dpr;
    el.height = H * dpr;
    ctx.scale(dpr, dpr);

    const count = W < 640 ? 110 : 180;
    const pieces: Piece[] = Array.from({ length: count }, (_, i) => {
      // Two cannons, bottom left and bottom right, aiming up and inwards.
      const left = i % 2 === 0;
      const angle = (left ? -62 : -118) * (Math.PI / 180) + (Math.random() - 0.5) * 0.7;
      const speed = (H / 38) * (0.6 + Math.random() * 0.6);
      return {
        x: left ? 0 : W,
        y: H * 0.85,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        w: 6 + Math.random() * 6,
        h: 8 + Math.random() * 8,
        spin: (Math.random() - 0.5) * 0.35,
        angle: Math.random() * Math.PI,
        colour: COLOURS[i % COLOURS.length],
        round: Math.random() < 0.25,
      };
    });

    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = now - start;
      ctx.clearRect(0, 0, W, H);
      ctx.globalAlpha = t > DURATION - 700 ? Math.max(0, (DURATION - t) / 700) : 1;
      for (const p of pieces) {
        p.vy += 0.28;
        p.vx *= 0.985;
        p.vy *= 0.985;
        p.x += p.vx;
        p.y += p.vy;
        p.angle += p.spin;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        ctx.fillStyle = p.colour;
        if (p.round) { ctx.beginPath(); ctx.arc(0, 0, p.w / 2, 0, Math.PI * 2); ctx.fill(); }
        else ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.angle)) + 2);
        ctx.restore();
      }
      if (t < DURATION) frame = requestAnimationFrame(tick);
      else { ctx.clearRect(0, 0, W, H); doneRef.current?.(); }
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  return <canvas ref={canvas} aria-hidden="true" className="pointer-events-none fixed inset-0 z-[110] h-full w-full" />;
}

export default Confetti;
