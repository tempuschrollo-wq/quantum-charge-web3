import { useCallback, useEffect, useRef, useState } from 'react';
import { SIDEBAR_BRAND_IMAGE } from '@/lib/assets/navAssets';
import {
  createRainField,
  createStrikeBolts,
  drawBolts,
  drawRain,
  runThunderFlash,
  type BoltSegment,
} from '@/utils/thunder';

const RAIN_COUNT = 55;

export function SidebarBrandStorm() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const flashRef = useRef<HTMLDivElement>(null);
  const boltsRef = useRef<BoltSegment[]>([]);
  const rainRef = useRef(createRainField(1, 1, RAIN_COUNT));
  const sizeRef = useRef({ w: 0, h: 0 });
  const [logoHit, setLogoHit] = useState(false);
  const hitTimerRef = useRef(0);

  const onStrike = useCallback(() => {
    window.clearTimeout(hitTimerRef.current);
    setLogoHit(true);
    hitTimerRef.current = window.setTimeout(() => setLogoHit(false), 550);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;

      const rect = parent.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      sizeRef.current = { w: rect.width, h: rect.height };
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      rainRef.current = createRainField(rect.width, rect.height, RAIN_COUNT);
    };

    const triggerLightning = () => {
      const { w, h } = sizeRef.current;
      if (w === 0 || h === 0) return;

      boltsRef.current = boltsRef.current.concat(createStrikeBolts(w, h));
      runThunderFlash(flashRef.current);
      onStrike();
    };

    resize();

    const resizeObserver = new ResizeObserver(resize);
    if (canvas.parentElement) {
      resizeObserver.observe(canvas.parentElement);
    }

    let frameId = 0;

    const animate = () => {
      const { w, h } = sizeRef.current;
      ctx.clearRect(0, 0, w, h);

      rainRef.current = drawRain(ctx, rainRef.current, w, h);
      boltsRef.current = drawBolts(ctx, boltsRef.current);

      if (Math.random() < 0.006) triggerLightning();
      if (Math.random() < 0.0025) {
        window.setTimeout(triggerLightning, 100 + Math.random() * 200);
      }

      frameId = window.requestAnimationFrame(animate);
    };

    frameId = window.requestAnimationFrame(animate);

    const initialA = window.setTimeout(triggerLightning, 1400);
    const initialB = window.setTimeout(triggerLightning, 1700);

    return () => {
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(initialA);
      window.clearTimeout(initialB);
      window.clearTimeout(hitTimerRef.current);
      resizeObserver.disconnect();
    };
  }, [onStrike]);

  return (
    <div className="sidebar-brand-storm">
      <canvas ref={canvasRef} className="sidebar-brand-storm__canvas" aria-hidden />
      <div ref={flashRef} className="sidebar-brand-storm__flash" aria-hidden />
      <img
        src={SIDEBAR_BRAND_IMAGE}
        alt="Quantum Charge"
        className={`sidebar-brand-storm__logo ${logoHit ? 'sidebar-brand-storm__logo--hit' : ''}`}
        draggable={false}
      />
    </div>
  );
}
