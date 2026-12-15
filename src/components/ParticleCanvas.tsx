import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
} from 'react';
import { CANDY_HEX } from './CandyGraphic';
import { CandyColor } from '../game/types';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
}

interface RingWave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  alpha: number;
}

interface BeamEffect {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  alpha: number;
  width: number;
}

interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  alpha: number;
  scale: number;
  life: number;
  maxLife: number;
}

export interface ParticleCanvasHandle {
  emitPop: (row: number, col: number, color: CandyColor, count?: number) => void;
  emitRowBeam: (row: number, color: CandyColor) => void;
  emitColBeam: (col: number, color: CandyColor) => void;
  emitShockwave: (row: number, col: number, color: CandyColor) => void;
  emitFloatingText: (row: number, col: number, text: string, color?: string) => void;
}

interface ParticleCanvasProps {
  boardSize: number;
}

export const ParticleCanvas = forwardRef<
  ParticleCanvasHandle,
  ParticleCanvasProps
>(({ boardSize }, ref) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const ringsRef = useRef<RingWave[]>([]);
  const beamsRef = useRef<BeamEffect[]>([]);
  const textsRef = useRef<FloatingText[]>([]);

  useImperativeHandle(ref, () => ({
    emitPop(row, col, color, count = 10) {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const cellW = canvas.width / boardSize;
      const cellH = canvas.height / boardSize;
      const cx = (col + 0.5) * cellW;
      const cy = (row + 0.5) * cellH;
      const hex = CANDY_HEX[color];

      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.5;
        const speed = 70 + Math.random() * 140;
        particlesRef.current.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 35,
          size: 3 + Math.random() * 4,
          color: i % 3 === 0 ? '#FEF3C7' : hex,
          alpha: 1,
          life: 0,
          maxLife: 0.42 + Math.random() * 0.25,
        });
      }
    },

    emitRowBeam(row, color) {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const cellH = canvas.height / boardSize;
      const y = (row + 0.5) * cellH;
      beamsRef.current.push({
        x1: 0,
        y1: y,
        x2: canvas.width,
        y2: y,
        color: CANDY_HEX[color],
        alpha: 1,
        width: cellH * 0.6,
      });
    },

    emitColBeam(col, color) {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const cellW = canvas.width / boardSize;
      const x = (col + 0.5) * cellW;
      beamsRef.current.push({
        x1: x,
        y1: 0,
        x2: x,
        y2: canvas.height,
        color: CANDY_HEX[color],
        alpha: 1,
        width: cellW * 0.6,
      });
    },

    emitShockwave(row, col, color) {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const cellW = canvas.width / boardSize;
      const cellH = canvas.height / boardSize;
      ringsRef.current.push({
        x: (col + 0.5) * cellW,
        y: (row + 0.5) * cellH,
        radius: cellW * 0.4,
        maxRadius: cellW * 2.4,
        color: CANDY_HEX[color],
        alpha: 0.95,
      });
    },

    emitFloatingText(row, col, text, color = '#FEF3C7') {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const cellW = canvas.width / boardSize;
      const cellH = canvas.height / boardSize;
      textsRef.current.push({
        x: (col + 0.5) * cellW,
        y: (row + 0.4) * cellH,
        vy: -48,
        text,
        color,
        alpha: 1,
        scale: 1,
        life: 0,
        maxLife: 0.78,
      });
    },
  }));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const syncSize = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        canvas.width = Math.round(rect.width);
        canvas.height = Math.round(rect.height);
      }
    };
    syncSize();
    window.addEventListener('resize', syncSize);

    let rafId = 0;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(rawDt, 0.05);

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Update & draw beams
      for (let i = beamsRef.current.length - 1; i >= 0; i--) {
        const b = beamsRef.current[i];
        b.alpha -= dt * 3.2;
        if (b.alpha <= 0) {
          beamsRef.current.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = b.alpha;
        ctx.strokeStyle = b.color;
        ctx.lineWidth = b.width * b.alpha;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(b.x1, b.y1);
        ctx.lineTo(b.x2, b.y2);
        ctx.stroke();

        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = Math.max(2, b.width * 0.28 * b.alpha);
        ctx.beginPath();
        ctx.moveTo(b.x1, b.y1);
        ctx.lineTo(b.x2, b.y2);
        ctx.stroke();
        ctx.restore();
      }

      // Update & draw shockwave rings
      for (let i = ringsRef.current.length - 1; i >= 0; i--) {
        const r = ringsRef.current[i];
        r.radius += (r.maxRadius - r.radius) * Math.min(1, dt * 11);
        r.alpha -= dt * 2.5;
        if (r.alpha <= 0) {
          ringsRef.current.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = r.alpha;
        ctx.strokeStyle = r.color;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Update & draw particles
      for (let i = particlesRef.current.length - 1; i >= 0; i--) {
        const p = particlesRef.current[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          particlesRef.current.splice(i, 1);
          continue;
        }
        p.vy += 290 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        const progress = p.life / p.maxLife;
        p.alpha = 1 - progress;

        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1 - progress * 0.4), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Update & draw floating score/combo text
      for (let i = textsRef.current.length - 1; i >= 0; i--) {
        const t = textsRef.current[i];
        t.life += dt;
        if (t.life >= t.maxLife) {
          textsRef.current.splice(i, 1);
          continue;
        }
        t.y += t.vy * dt;
        const progress = t.life / t.maxLife;
        t.alpha = progress < 0.65 ? 1 : 1 - (progress - 0.65) / 0.35;

        ctx.save();
        ctx.globalAlpha = t.alpha;
        ctx.font = '700 18px "Cairo", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 4;
        ctx.strokeStyle = 'rgba(22, 14, 25, 0.85)';
        ctx.strokeText(t.text, t.x, t.y);
        ctx.fillStyle = t.color;
        ctx.fillText(t.text, t.x, t.y);
        ctx.restore();
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', syncSize);
    };
  }, [boardSize]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 h-full w-full z-20"
    />
  );
});

ParticleCanvas.displayName = 'ParticleCanvas';
