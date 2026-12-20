import { useEffect, useRef, useState } from 'react';
import { mountRoyalCornerDecor } from '../three/royalCornerDecor';
import { isMobileViewportOrDevice } from '../three/studioSetup';

function GoldTasselSvgFallback({ side }: { side: 'left' | 'right' }) {
  return (
    <svg
      viewBox="0 0 80 140"
      className="h-full w-full drop-shadow-[0_4px_14px_rgba(245,207,122,0.35)]"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`tasselGold-${side}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFF5D4" />
          <stop offset="45%" stopColor="#E6B954" />
          <stop offset="100%" stopColor="#A6741D" />
        </linearGradient>
      </defs>
      <g transform={side === 'right' ? 'translate(80,0) scale(-1,1)' : undefined}>
        {/* Crystal chandelier drop */}
        <line x1="60" y1="0" x2="60" y2="42" stroke="#F4CE72" strokeWidth="1.5" />
        <polygon points="60,42 68,58 60,74 52,58" fill="#E8F0FF" opacity="0.82" stroke="#FFF4D0" strokeWidth="0.8" />
        {/* Silk tassel cord & golden bell */}
        <line x1="34" y1="0" x2="34" y2="48" stroke={`url(#tasselGold-${side})`} strokeWidth="2.8" />
        <ellipse cx="34" cy="50" rx="6" ry="3.5" fill="#F8E2A6" />
        <path d="M26 53 L42 53 L46 66 L22 66 Z" fill={`url(#tasselGold-${side})`} />
        <path d="M21 66 L47 66 L52 114 L16 114 Z" fill={`url(#tasselGold-${side})`} opacity="0.92" />
        <line x1="25" y1="68" x2="22" y2="112" stroke="#FFF3CC" strokeWidth="0.8" opacity="0.6" />
        <line x1="34" y1="68" x2="34" y2="113" stroke="#FFF3CC" strokeWidth="0.8" opacity="0.7" />
        <line x1="43" y1="68" x2="46" y2="112" stroke="#FFF3CC" strokeWidth="0.8" opacity="0.6" />
      </g>
    </svg>
  );
}

/**
 * Renders ornate swaying royal gold silk tassels & crystal prisms.
 * Uses crisp zero-overhead SVG/CSS on mobile phones to reserve scarce mobile WebGL contexts
 * strictly for the hero 3D Envelope and 3D Paris Eiffel Tower!
 */
export function RoyalCornerDecor() {
  const leftRef = useRef<HTMLDivElement | null>(null);
  const rightRef = useRef<HTMLDivElement | null>(null);
  const [useSvgFallback, setUseSvgFallback] = useState(() => isMobileViewportOrDevice());

  useEffect(() => {
    if (useSvgFallback) return;
    const l = leftRef.current;
    const r = rightRef.current;
    const leftHandle = l ? mountRoyalCornerDecor(l, 'left', () => setUseSvgFallback(true)) : null;
    const rightHandle = r ? mountRoyalCornerDecor(r, 'right', () => setUseSvgFallback(true)) : null;
    if (!leftHandle || !rightHandle) {
      leftHandle?.dispose();
      rightHandle?.dispose();
      setUseSvgFallback(true);
      return;
    }
    return () => {
      leftHandle.dispose();
      rightHandle.dispose();
    };
  }, [useSvgFallback]);

  return (
    <div className="pointer-events-none fixed inset-x-0 top-[56px] z-[5] flex justify-between sm:z-20" aria-hidden="true">
      <div
        ref={leftRef}
        data-testid="royal-tassel-left"
        className="-ml-4 h-[116px] w-[76px] opacity-75 sm:ml-0 sm:h-[205px] sm:w-[158px] sm:opacity-100"
      >
        {useSvgFallback && <GoldTasselSvgFallback side="left" />}
      </div>
      <div
        ref={rightRef}
        data-testid="royal-tassel-right"
        className="-mr-4 h-[116px] w-[76px] opacity-75 sm:mr-0 sm:h-[205px] sm:w-[158px] sm:opacity-100"
      >
        {useSvgFallback && <GoldTasselSvgFallback side="right" />}
      </div>
    </div>
  );
}
