import { useEffect, useRef, useState } from 'react';
import { GRAND_WISH_PHRASES, PRISM_SHEEN_COLORS } from '../utils/celebrationGame';

interface SkyShotRocket {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetY: number;
  color: string;
  trail: Array<{ x: number; y: number }>;
}

interface FireworkSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  decay: number;
  size: number;
  color: string;
  twinkle: boolean;
}

interface GoldenPetal {
  x: number;
  y: number;
  rx: number;
  ry: number;
  vy: number;
  vx: number;
  rot: number;
  vRot: number;
  phase: number;
  alpha: number;
  color: string;
}

interface ConfettiRibbon {
  x: number;
  y: number;
  w: number;
  h: number;
  vy: number;
  vx: number;
  rotation: number;
  vRot: number;
  color: string;
}

interface WishStarProjectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  label: string;
  trail: Array<{ x: number; y: number }>;
}

interface SkyWishCaption {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
}

interface BokehOrb {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  phase: number;
  alpha: number;
  rgb: string;
}

export interface SkyCanvasHandle {
  burstAt: (clientX: number, clientY: number, showPhrase?: boolean, mega?: boolean) => void;
  launchMegaVolley: () => void;
  launchPrismStardust: () => void;
  launchWishStars: (labels: string[]) => void;
}

interface CelebrationSkyCanvasProps {
  prismOn: boolean;
  petalsOn: boolean;
  canvasRefHandle: React.MutableRefObject<SkyCanvasHandle | null>;
}

export function CelebrationSkyCanvas({
  prismOn,
  petalsOn,
  canvasRefHandle,
}: CelebrationSkyCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rocketsRef = useRef<SkyShotRocket[]>([]);
  const sparksRef = useRef<FireworkSpark[]>([]);
  const petalsRef = useRef<GoldenPetal[]>([]);
  const confettiRef = useRef<ConfettiRibbon[]>([]);
  const wishStarsRef = useRef<WishStarProjectile[]>([]);
  const starsRef = useRef<Array<{ x: number; y: number; r: number; phase: number; gold: boolean }>>([]);
  const bokehRef = useRef<BokehOrb[]>([]);
  const burstCountRef = useRef(0);
  const wishIdRef = useRef(0);

  const modesRef = useRef({ prismOn, petalsOn });
  modesRef.current = { prismOn, petalsOn };

  const [burstCount, setBurstCount] = useState(0);
  const [floatingWishes, setFloatingWishes] = useState<SkyWishCaption[]>([]);

  const spawnPrismBurst = (x: number, y: number, showPhrase = false, mega = false) => {
    const sparks = sparksRef.current;
    const cap = mega ? 620 : 480;
    if (sparks.length > cap) {
      sparks.splice(0, sparks.length - Math.floor(cap * 0.72));
    }

    const baseIdx = burstCountRef.current;
    const primary = PRISM_SHEEN_COLORS[baseIdx % PRISM_SHEEN_COLORS.length];
    const secondary = PRISM_SHEEN_COLORS[(baseIdx + 2) % PRISM_SHEEN_COLORS.length];
    const tertiary = PRISM_SHEEN_COLORS[(baseIdx + 4) % PRISM_SHEEN_COLORS.length];
    const count = mega ? 68 : 44;
    const isHalo = baseIdx % 3 === 1;

    for (let i = 0; i < count; i++) {
      const angle = isHalo
        ? (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.08
        : Math.random() * Math.PI * 2;
      const speed = isHalo
        ? (mega ? 3.2 : 2.3) + Math.random() * 1.4
        : (mega ? 1.5 : 1.0) + Math.random() * (mega ? 5.2 : 3.6);
      const color =
        i % 4 === 0
          ? '#FFF8E6' // diamond white core
          : i % 3 === 0
          ? '#F3CE76' // liquid champagne gold
          : i % 3 === 1
          ? primary
          : i % 2 === 0
          ? secondary
          : tertiary;
      sparks.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        alpha: 1,
        decay: (mega ? 0.01 : 0.013) + Math.random() * 0.011,
        size: (mega ? 1.8 : 1.4) + Math.random() * 2.0,
        color,
        twinkle: Math.random() > 0.38,
      });
    }

    burstCountRef.current += 1;
    setBurstCount(burstCountRef.current);

    if (showPhrase) {
      const id = wishIdRef.current++;
      const text = GRAND_WISH_PHRASES[burstCountRef.current % GRAND_WISH_PHRASES.length];
      const clampedX = Math.max(92, Math.min(window.innerWidth - 92, x));
      const clampedY = Math.max(92, Math.min(window.innerHeight - 92, y));
      setFloatingWishes((prev) => [...prev.slice(-3), { id, x: clampedX, y: clampedY, text, color: '#F7E0A3' }]);
      window.setTimeout(() => {
        setFloatingWishes((prev) => prev.filter((item) => item.id !== id));
      }, 2600);
    }
  };

  const launchRocket = (targetX?: number, targetY?: number) => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const startX = targetX ?? w * (0.14 + Math.random() * 0.72);
    const destY = targetY ?? h * (0.12 + Math.random() * 0.34);
    const color = PRISM_SHEEN_COLORS[Math.floor(Math.random() * PRISM_SHEEN_COLORS.length)];
    rocketsRef.current.push({
      x: startX + (Math.random() - 0.5) * 40,
      y: h + 12,
      vx: (Math.random() - 0.5) * 0.75,
      vy: -(9.5 + Math.random() * 3.8),
      targetY: destY,
      color,
      trail: [],
    });
  };

  useEffect(() => {
    canvasRefHandle.current = {
      burstAt: (clientX, clientY, showPhrase = true, mega = false) => {
        spawnPrismBurst(clientX, clientY, showPhrase, mega);
      },
      launchMegaVolley: () => {
        const w = window.innerWidth;
        const h = window.innerHeight;
        launchRocket(w * 0.18, h * 0.22);
        launchRocket(w * 0.82, h * 0.22);
        window.setTimeout(() => {
          spawnPrismBurst(w * 0.25, h * 0.25, false, true);
          spawnPrismBurst(w * 0.75, h * 0.22, false, true);
        }, 260);
        window.setTimeout(() => spawnPrismBurst(w * 0.5, h * 0.18, true, true), 520);
      },
      launchPrismStardust: () => {
        const w = window.innerWidth;
        const h = window.innerHeight;
        for (let i = 0; i < 4; i++) {
          window.setTimeout(() => {
            spawnPrismBurst(
              w * (0.16 + Math.random() * 0.68),
              h * (0.16 + Math.random() * 0.45),
              i === 3,
              false
            );
          }, i * 160);
        }
      },
      launchWishStars: (labels: string[]) => {
        const w = window.innerWidth;
        const h = window.innerHeight;
        const slots = labels.slice(0, 3);
        slots.forEach((label, idx) => {
          window.setTimeout(() => {
            const x = w * (0.3 + idx * 0.2);
            wishStarsRef.current.push({
              x,
              y: h * 0.72,
              vx: (idx - 1) * 0.65 + (Math.random() - 0.5) * 0.35,
              vy: -(6.8 + idx * 0.55),
              life: 1.0,
              label,
              trail: [],
            });
          }, idx * 210);
        });
      },
    };
  }, [canvasRefHandle]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const starCount = w < 640 ? 58 : 96;
      starsRef.current = Array.from({ length: starCount }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 0.7 + Math.random() * 1.65,
        phase: Math.random() * Math.PI * 2,
        gold: Math.random() > 0.36,
      }));

      // Soft luminous champagne-gold, sapphire & violet bokeh light orbs drifting across the screen
      const bokehPalette = [
        '245, 207, 122', // champagne gold
        '255, 232, 168', // warm pearl gold
        '130, 174, 255', // royal sapphire
        '186, 146, 255', // luminous violet
        '244, 184, 198', // soft rose prism
      ];
      const bokehCount = w < 640 ? 14 : 22;
      bokehRef.current = Array.from({ length: bokehCount }, (_, idx) => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 34 + Math.random() * 68,
        vx: (Math.random() - 0.5) * 0.24,
        vy: -0.08 - Math.random() * 0.16,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.08 + Math.random() * 0.09,
        rgb: bokehPalette[idx % bokehPalette.length],
      }));

      // Floating 3D-tilted golden rose petals
      const petalCount = w < 640 ? 18 : 28;
      petalsRef.current = Array.from({ length: petalCount }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        rx: 5 + Math.random() * 4.5,
        ry: 2.8 + Math.random() * 2.4,
        vy: 0.55 + Math.random() * 0.85,
        vx: (Math.random() - 0.5) * 0.45,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.04,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.48 + Math.random() * 0.4,
        color: Math.random() > 0.35 ? '#E8BE5A' : '#F4BAC8',
      }));

      // Delicate champagne & prism confetti ribbons
      const confCount = w < 640 ? 22 : 38;
      confettiRef.current = Array.from({ length: confCount }, () => ({
        x: Math.random() * w,
        y: Math.random() * h - h * 0.3,
        w: 4.5 + Math.random() * 4.5,
        h: 8 + Math.random() * 6,
        vy: 1.05 + Math.random() * 1.25,
        vx: (Math.random() - 0.5) * 0.8,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.09,
        color: PRISM_SHEEN_COLORS[Math.floor(Math.random() * PRISM_SHEEN_COLORS.length)],
      }));
    };

    resize();
    window.addEventListener('resize', resize);

    // Zero-click instant celebration: fire first sky-shot & prism burst immediately on load!
    const w0 = window.innerWidth;
    const h0 = window.innerHeight;
    spawnPrismBurst(w0 * 0.22, h0 * 0.2, false, false);
    spawnPrismBurst(w0 * 0.78, h0 * 0.19, false, false);

    // Continuous endless loop: launch sky-shot & golden-prism burst every 1.5 seconds!
    const autoLoopId = window.setInterval(() => {
      if (document.hidden) return;
      launchRocket();
      const cw = window.innerWidth;
      const ch = window.innerHeight;
      window.setTimeout(() => {
        if (!document.hidden) {
          spawnPrismBurst(cw * (0.14 + Math.random() * 0.72), ch * (0.12 + Math.random() * 0.32), false, false);
        }
      }, 420);
    }, 1500);

    let rafId = 0;
    let time = 0;

    const render = () => {
      time += 0.016;
      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);

      // Warm champagne-gold & sapphire-violet aurora light waves (soft feathered edges)
      if (modesRef.current.prismOn) {
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        for (let band = 0; band < 3; band++) {
          const baseY = h * (0.1 + band * 0.24);
          const vGrad = ctx.createLinearGradient(0, baseY - 90, 0, baseY + 170);
          if (band === 0) {
            vGrad.addColorStop(0, 'rgba(245, 207, 122, 0)');
            vGrad.addColorStop(0.45, 'rgba(245, 207, 122, 0.13)');
            vGrad.addColorStop(0.66, 'rgba(255, 224, 150, 0.09)');
            vGrad.addColorStop(1, 'rgba(245, 207, 122, 0)');
          } else if (band === 1) {
            vGrad.addColorStop(0, 'rgba(130, 168, 255, 0)');
            vGrad.addColorStop(0.48, 'rgba(132, 166, 255, 0.1)');
            vGrad.addColorStop(0.68, 'rgba(202, 156, 255, 0.085)');
            vGrad.addColorStop(1, 'rgba(186, 146, 255, 0)');
          } else {
            vGrad.addColorStop(0, 'rgba(245, 207, 122, 0)');
            vGrad.addColorStop(0.5, 'rgba(245, 198, 122, 0.09)');
            vGrad.addColorStop(0.7, 'rgba(244, 184, 198, 0.065)');
            vGrad.addColorStop(1, 'rgba(216, 194, 255, 0)');
          }
          ctx.fillStyle = vGrad;
          ctx.beginPath();
          ctx.moveTo(0, baseY - 90);
          for (let x = 0; x <= w; x += 60) {
            const wy = baseY - 36 + Math.sin(x * 0.0036 + time * 0.62 + band * 2.0) * 34;
            ctx.lineTo(x, wy);
          }
          ctx.lineTo(w, baseY + 170);
          for (let x = w; x >= 0; x -= 60) {
            const wy = baseY + 115 + Math.cos(x * 0.0032 + time * 0.52 + band * 1.35) * 32;
            ctx.lineTo(x, wy);
          }
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      // Soft glowing floating bokeh light orbs
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      for (const orb of bokehRef.current) {
        orb.x += orb.vx + Math.sin(time * 0.38 + orb.phase) * 0.14;
        orb.y += orb.vy;
        if (orb.y < -orb.r - 10) {
          orb.y = h + orb.r + 10;
          orb.x = Math.random() * w;
        }
        if (orb.x < -orb.r) orb.x = w + orb.r;
        if (orb.x > w + orb.r) orb.x = -orb.r;

        const breathe = orb.alpha * (0.72 + 0.28 * Math.sin(time * 0.9 + orb.phase));
        const g = ctx.createRadialGradient(orb.x, orb.y, 0, orb.x, orb.y, orb.r);
        g.addColorStop(0, `rgba(${orb.rgb}, ${(breathe * 1.35).toFixed(3)})`);
        g.addColorStop(0.45, `rgba(${orb.rgb}, ${(breathe * 0.55).toFixed(3)})`);
        g.addColorStop(1, `rgba(${orb.rgb}, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(orb.x, orb.y, orb.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Shimmering golden & diamond stardust particles
      for (const s of starsRef.current) {
        const pulse = 0.5 + 0.5 * Math.sin(time * 1.9 + s.phase);
        const alpha = 0.28 + 0.65 * pulse;
        ctx.fillStyle = s.gold
          ? `rgba(255, 224, 146, ${alpha.toFixed(3)})`
          : `rgba(232, 240, 255, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
        if (s.gold && pulse > 0.72) {
          ctx.fillStyle = `rgba(255, 232, 168, ${(alpha * 0.28).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r * 3.1, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Floating 3D-tilted golden rose petals & champagne confetti
      if (modesRef.current.petalsOn) {
        for (const p of petalsRef.current) {
          p.y += p.vy;
          p.x += p.vx + Math.sin(time * 1.3 + p.phase) * 0.65;
          p.rot += p.vRot;
          if (p.y > h + 18) {
            p.y = -18;
            p.x = Math.random() * w;
          }
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.scale(1, 0.45 + 0.55 * Math.abs(Math.cos(time * 1.8 + p.phase)));
          ctx.fillStyle = p.color;
          ctx.globalAlpha = p.alpha;
          ctx.beginPath();
          ctx.ellipse(0, 0, p.rx, p.ry, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        for (const c of confettiRef.current) {
          c.y += c.vy;
          c.x += c.vx + Math.sin(time * 2.0 + c.rotation) * 0.5;
          c.rotation += c.vRot;
          if (c.y > h + 16) {
            c.y = -18;
            c.x = Math.random() * w;
          }
          ctx.save();
          ctx.translate(c.x, c.y);
          ctx.rotate(c.rotation);
          ctx.scale(1, Math.max(0.25, Math.abs(Math.cos(c.rotation * 1.7))));
          ctx.fillStyle = c.color;
          ctx.globalAlpha = 0.68;
          ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
          ctx.restore();
        }
      }

      // Ascending golden sky-shot rockets
      const rockets = rocketsRef.current;
      if (rockets.length > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let i = rockets.length - 1; i >= 0; i--) {
          const r = rockets[i];
          r.trail.push({ x: r.x, y: r.y });
          if (r.trail.length > 10) r.trail.shift();
          r.x += r.vx;
          r.y += r.vy;
          r.vy *= 0.982;

          ctx.strokeStyle = r.color;
          ctx.lineWidth = 2;
          ctx.globalAlpha = 0.72;
          ctx.beginPath();
          r.trail.forEach((pt, idx) => {
            if (idx === 0) ctx.moveTo(pt.x, pt.y);
            else ctx.lineTo(pt.x, pt.y);
          });
          ctx.stroke();

          ctx.fillStyle = '#FFF8E6';
          ctx.globalAlpha = 0.95;
          ctx.beginPath();
          ctx.arc(r.x, r.y, 2.3, 0, Math.PI * 2);
          ctx.fill();

          if (r.y <= r.targetY || r.vy > -1.2) {
            spawnPrismBurst(r.x, r.y, false, false);
            rockets.splice(i, 1);
          }
        }
        ctx.restore();
      }

      // Rising sealed Wish Stars
      const wishStars = wishStarsRef.current;
      if (wishStars.length > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let i = wishStars.length - 1; i >= 0; i--) {
          const ws = wishStars[i];
          ws.trail.push({ x: ws.x, y: ws.y });
          if (ws.trail.length > 18) ws.trail.shift();
          ws.x += ws.vx;
          ws.y += ws.vy;
          ws.life -= 0.0085;

          ctx.strokeStyle = '#F5CF7A';
          ctx.lineWidth = 3;
          ctx.globalAlpha = Math.max(0, ws.life * 0.75);
          ctx.beginPath();
          ws.trail.forEach((pt, idx) => {
            if (idx === 0) ctx.moveTo(pt.x, pt.y);
            else ctx.lineTo(pt.x, pt.y);
          });
          ctx.stroke();

          ctx.fillStyle = '#FFF7DC';
          ctx.globalAlpha = Math.max(0, ws.life);
          ctx.beginPath();
          ctx.arc(ws.x, ws.y, 5.5, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#F5CF7A';
          ctx.globalAlpha = Math.max(0, ws.life * 0.35);
          ctx.beginPath();
          ctx.arc(ws.x, ws.y, 16, 0, Math.PI * 2);
          ctx.fill();

          if (ws.life <= 0 || ws.y < -30) {
            spawnPrismBurst(ws.x, Math.max(60, ws.y), false, true);
            wishStars.splice(i, 1);
          }
        }
        ctx.restore();
      }

      // Golden-prism firework sparks
      const sparks = sparksRef.current;
      if (sparks.length > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let i = sparks.length - 1; i >= 0; i--) {
          const p = sparks[i];
          const px = p.x;
          const py = p.y;
          p.vx *= 0.968;
          p.vy *= 0.968;
          p.vy += 0.04;
          p.x += p.vx;
          p.y += p.vy;
          p.alpha -= p.decay;

          if (p.alpha <= 0.01) {
            sparks.splice(i, 1);
            continue;
          }

          const a = p.twinkle ? Math.max(0, p.alpha * (0.65 + Math.random() * 0.35)) : Math.max(0, p.alpha);
          ctx.strokeStyle = p.color;
          ctx.globalAlpha = a * 0.56;
          ctx.lineWidth = Math.max(1, p.size * 0.9);
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();

          ctx.fillStyle = p.color;
          ctx.globalAlpha = a * 0.24;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 2.5, 0, Math.PI * 2);
          ctx.fill();

          ctx.globalAlpha = a;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 0.85, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => {
      window.clearInterval(autoLoopId);
      window.removeEventListener('resize', resize);
      window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <>
      <canvas
        ref={canvasRef}
        data-testid="celebration-sky-canvas"
        data-fireworks-count={burstCount}
        data-prism-active={String(prismOn)}
        data-petals-active={String(petalsOn)}
        className="pointer-events-none fixed inset-0 z-0"
        aria-hidden="true"
      />
      <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden" aria-hidden="true">
        {floatingWishes.map((wish) => (
          <span
            key={wish.id}
            className="sky-caption absolute whitespace-nowrap font-[family-name:var(--font-editorial)] text-xl font-medium italic tracking-wide drop-shadow-[0_2px_12px_rgba(0,0,0,0.85)]"
            style={{ left: `${wish.x}px`, top: `${wish.y}px`, color: wish.color }}
          >
            {wish.text}
          </span>
        ))}
      </div>
    </>
  );
}
