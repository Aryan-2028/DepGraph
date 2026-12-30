import { useEffect, useRef } from 'react';
import { useTheme } from '../../context/ThemeContext';

interface GraphNodePoint {
  baseX: number;
  baseY: number;
  x: number;
  y: number;
  phase: number;
  ampX: number;
  ampY: number;
  radius: number;
}

interface GraphEdgeLink {
  from: number;
  to: number;
  pulseOffset: number;
  pulseSpeed: number;
}

const NODE_LAYOUT: Array<[number, number, number]> = [
  [0.08, 0.22, 3.2],
  [0.18, 0.56, 2.8],
  [0.24, 0.14, 2.6],
  [0.34, 0.42, 3.4],
  [0.44, 0.72, 2.8],
  [0.52, 0.24, 3.2],
  [0.64, 0.54, 3.6],
  [0.72, 0.18, 2.6],
  [0.82, 0.42, 3.2],
  [0.88, 0.74, 2.8],
  [0.93, 0.22, 2.6],
];

const EDGE_LINKS: Array<[number, number]> = [
  [0, 1],
  [0, 2],
  [1, 3],
  [2, 3],
  [2, 5],
  [3, 4],
  [3, 5],
  [4, 6],
  [5, 6],
  [5, 7],
  [6, 8],
  [6, 9],
  [7, 8],
  [7, 10],
  [8, 9],
  [8, 10],
];

interface DependencyNetworkBackgroundProps {
  className?: string;
}

/**
 * Lightweight, engineering-inspired directed graph network background.
 * - Renders subtle nodes, fine dependency lines, occasional traveling pulses,
 *   and gentle mouse-proximity illumination.
 * - Automatically disables animation when `prefers-reduced-motion` is enabled.
 */
export function DependencyNetworkBackground({
  className = '',
}: DependencyNetworkBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({
    x: -9999,
    y: -9999,
    active: false,
  });
  const { theme } = useTheme();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const nodes: GraphNodePoint[] = NODE_LAYOUT.map(([rx, ry, radius], i) => ({
      baseX: rx,
      baseY: ry,
      x: 0,
      y: 0,
      phase: i * 0.9,
      ampX: 5 + (i % 3) * 2,
      ampY: 4 + ((i + 1) % 3) * 2,
      radius,
    }));

    const edges: GraphEdgeLink[] = EDGE_LINKS.map(([from, to], i) => ({
      from,
      to,
      pulseOffset: (i * 0.23) % 1,
      pulseSpeed: 0.08 + (i % 4) * 0.015,
    }));

    let width = 0;
    let height = 0;
    let rafId = 0;
    let lastTime = performance.now();

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(rect.width, 1);
      height = Math.max(rect.height, 1);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const handlePointerMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      if (x >= 0 && x <= rect.width && y >= 0 && y <= rect.height) {
        pointerRef.current = { x, y, active: true };
      } else {
        pointerRef.current.active = false;
      }
    };

    const drawFrame = (now: number) => {
      const elapsedSec = now * 0.001;
      const dt = Math.min((now - lastTime) * 0.001, 0.1);
      lastTime = now;

      ctx.clearRect(0, 0, width, height);

      for (const n of nodes) {
        const driftX = reducedMotion ? 0 : Math.sin(elapsedSec * 0.35 + n.phase) * n.ampX;
        const driftY = reducedMotion ? 0 : Math.cos(elapsedSec * 0.28 + n.phase) * n.ampY;
        n.x = n.baseX * width + driftX;
        n.y = n.baseY * height + driftY;
      }

      const isDark = theme === 'dark';
      const baseEdgeAlpha = isDark ? 0.16 : 0.14;
      const baseNodeAlpha = isDark ? 0.38 : 0.32;
      const baseRgb = isDark ? '58, 173, 114' : '27, 101, 65';
      const pulseRgb = isDark ? '138, 211, 171' : '33, 124, 79';

      const pointer = pointerRef.current;

      // Draw edges + optional pulses
      for (const edge of edges) {
        const a = nodes[edge.from];
        const b = nodes[edge.to];

        let proximityBoost = 0;
        if (pointer.active) {
          const midX = (a.x + b.x) * 0.5;
          const midY = (a.y + b.y) * 0.5;
          const dist = Math.hypot(pointer.x - midX, pointer.y - midY);
          if (dist < 160) {
            proximityBoost = (1 - dist / 160) * 0.32;
          }
        }

        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.strokeStyle = `rgba(${baseRgb}, ${baseEdgeAlpha + proximityBoost})`;
        ctx.lineWidth = proximityBoost > 0.08 ? 1.35 : 1;
        ctx.stroke();

        if (!reducedMotion) {
          edge.pulseOffset = (edge.pulseOffset + edge.pulseSpeed * dt) % 1;
          const t = edge.pulseOffset;
          if (t < 0.65) {
            const norm = t / 0.65;
            const px = a.x + (b.x - a.x) * norm;
            const py = a.y + (b.y - a.y) * norm;
            ctx.beginPath();
            ctx.arc(px, py, 1.8, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(${pulseRgb}, ${0.55 * Math.sin(norm * Math.PI)})`;
            ctx.fill();
          }
        }
      }

      // Draw nodes + subtle hover halo
      for (const n of nodes) {
        let proximityBoost = 0;
        if (pointer.active) {
          const dist = Math.hypot(pointer.x - n.x, pointer.y - n.y);
          if (dist < 140) {
            proximityBoost = (1 - dist / 140) * 0.45;
          }
        }

        if (proximityBoost > 0.05) {
          ctx.beginPath();
          ctx.arc(n.x, n.y, n.radius + 5, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${pulseRgb}, ${proximityBoost * 0.25})`;
          ctx.fill();
        }

        ctx.beginPath();
        ctx.arc(n.x, n.y, n.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${baseRgb}, ${baseNodeAlpha + proximityBoost})`;
        ctx.fill();
      }

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    resize();
    drawFrame(performance.now());

    window.addEventListener('resize', resize);
    window.addEventListener('mousemove', handlePointerMove, { passive: true });

    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', handlePointerMove);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [theme]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    />
  );
}
