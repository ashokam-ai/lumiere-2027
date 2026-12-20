import { useEffect, useRef, useState } from 'react';
import { Gift, Sparkles } from 'lucide-react';
import {
  createRoyalGift,
  formatDropCounter,
  formatUnlockedGiftCounter,
  RoyalGiftBox,
} from '../utils/celebrationGame';
import { celebrationAudio } from '../audio/celebrationAudio';
import {
  EiffelTowerCallbacks,
  EiffelTowerHandle,
  mountEiffelTowerScene,
} from '../three/eiffelTowerScene';
import { CelestialChronoDial } from './CelestialChronoDial';

function EiffelTowerSvgFallback({
  sparkleOn,
  droppedCount,
  onSummitTap,
}: {
  sparkleOn: boolean;
  droppedCount: number;
  onSummitTap: () => void;
}) {
  return (
    <div
      data-testid="eiffel-tower-fallback"
      className="relative flex h-full w-full items-end justify-center overflow-hidden bg-gradient-to-b from-[#070E29] via-[#101E52] to-[#1D184A]"
    >
      {/* Rotating diagonal golden searchlight beams */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[18%] left-1/2 h-[380px] w-[140px] -translate-x-1/2 origin-top rotate-[52deg] bg-gradient-to-b from-[#FFF1C4]/28 via-[#E8BE5A]/10 to-transparent blur-md transition-opacity duration-700"
        style={{ opacity: sparkleOn ? 0.95 : 0.45 }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[18%] left-1/2 h-[380px] w-[140px] -translate-x-1/2 origin-top -rotate-[52deg] bg-gradient-to-b from-[#FFF1C4]/28 via-[#E8BE5A]/10 to-transparent blur-md transition-opacity duration-700"
        style={{ opacity: sparkleOn ? 0.95 : 0.45 }}
      />

      {/* Champ de Mars soft warm horizon glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-0 bottom-0 left-0 h-28 bg-gradient-to-t from-[#E8BE5A]/18 via-[#263372]/25 to-transparent"
      />

      <svg
        viewBox="0 0 360 440"
        className="relative z-10 h-[94%] w-auto max-w-full drop-shadow-[0_0_24px_rgba(232,190,90,0.28)]"
        role="img"
        aria-label="Illuminated golden Paris Eiffel Tower"
      >
        <defs>
          <linearGradient id="eiffelGold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFF1C8" />
            <stop offset="45%" stopColor="#D9A845" />
            <stop offset="100%" stopColor="#8C6320" />
          </linearGradient>
          <linearGradient id="eiffelShadow" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#C9993B" />
            <stop offset="100%" stopColor="#5C3F14" />
          </linearGradient>
          <radialGradient id="beaconGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFF8DC" stopOpacity="1" />
            <stop offset="40%" stopColor="#F5CF7A" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#E8BE5A" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Beacon aura at summit */}
        <circle cx="180" cy="48" r={sparkleOn ? 30 : 20} fill="url(#beaconGlow)" />

        {/* Broadcast spire */}
        <line x1="180" y1="22" x2="180" y2="76" stroke="#FFF1C8" strokeWidth="2.8" strokeLinecap="round" />
        <rect x="174" y="70" width="12" height="12" rx="2" fill="url(#eiffelGold)" />

        {/* Main sweeping silhouette legs */}
        <path
          d="M174 82 C171 155, 162 238, 126 320 L80 412 L114 412 L144 352 C158 320, 202 320, 216 352 L246 412 L280 412 L234 320 C198 238, 189 155, 186 82 Z"
          fill="url(#eiffelShadow)"
          fillOpacity="0.48"
          stroke="url(#eiffelGold)"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />

        {/* Semicircular base arch */}
        <path
          d="M126 412 A54 52 0 0 1 234 412"
          fill="none"
          stroke="url(#eiffelGold)"
          strokeWidth="3.2"
        />
        <path
          d="M135 412 A45 43 0 0 1 225 412"
          fill="none"
          stroke="#FFF1C8"
          strokeWidth="1"
          strokeOpacity="0.65"
        />

        {/* Inner iron-lattice cross-bracing */}
        <g stroke="#F5CF7A" strokeWidth="1.2" strokeOpacity="0.6">
          <line x1="168" y1="120" x2="192" y2="120" />
          <line x1="164" y1="165" x2="196" y2="165" />
          <line x1="158" y1="210" x2="202" y2="210" />
          <line x1="149" y1="255" x2="211" y2="255" />
          <line x1="138" y1="296" x2="222" y2="296" />
          <line x1="169" y1="100" x2="191" y2="145" />
          <line x1="191" y1="100" x2="169" y2="145" />
          <line x1="162" y1="165" x2="200" y2="210" />
          <line x1="198" y1="165" x2="160" y2="210" />
          <line x1="154" y1="215" x2="208" y2="255" />
          <line x1="206" y1="215" x2="152" y2="255" />
          <line x1="144" y1="260" x2="218" y2="296" />
          <line x1="216" y1="260" x2="142" y2="296" />
          <line x1="120" y1="335" x2="94" y2="405" />
          <line x1="240" y1="335" x2="266" y2="405" />
        </g>

        {/* Three tiered observation decks */}
        <rect x="163" y="84" width="34" height="9" rx="2" fill="url(#eiffelGold)" />
        <rect x="148" y="218" width="64" height="11" rx="2" fill="url(#eiffelGold)" />
        <rect x="118" y="316" width="124" height="14" rx="2.5" fill="url(#eiffelGold)" />
        <line x1="124" y1="323" x2="236" y2="323" stroke="#FFF8DC" strokeWidth="1.4" strokeOpacity="0.85" />

        {/* Ground esplanade line */}
        <line x1="40" y1="414" x2="320" y2="414" stroke="#E8BE5A" strokeWidth="1.5" strokeOpacity="0.55" />

        {/* Twinkling golden fairy lights */}
        <g fill="#FFF8DC" opacity={sparkleOn ? 0.95 : 0.4}>
          <circle cx="177" cy="112" r="1.8" />
          <circle cx="184" cy="138" r="1.5" />
          <circle cx="172" cy="158" r="1.7" />
          <circle cx="188" cy="182" r="1.8" />
          <circle cx="166" cy="202" r="1.6" />
          <circle cx="194" cy="212" r="1.5" />
          <circle cx="155" cy="242" r="1.9" />
          <circle cx="205" cy="248" r="1.7" />
          <circle cx="176" cy="268" r="1.8" />
          <circle cx="186" cy="288" r="1.6" />
          <circle cx="142" cy="306" r="1.8" />
          <circle cx="218" cy="308" r="1.7" />
          <circle cx="110" cy="364" r="1.9" />
          <circle cx="250" cy="368" r="1.8" />
          <circle cx="96" cy="396" r="1.7" />
          <circle cx="264" cy="398" r="1.7" />
        </g>

        {/* Interactive golden silk parachute emblem when a gift has been dropped */}
        {droppedCount > 0 && (
          <g transform="translate(242, 118)">
            <path
              d="M0 32 C4 2, 56 2, 60 32 Q45 24, 30 32 Q15 24, 0 32 Z"
              fill="url(#eiffelGold)"
              stroke="#FFF4D0"
              strokeWidth="1.2"
            />
            <line x1="8" y1="31" x2="26" y2="66" stroke="#F5CF7A" strokeWidth="1" />
            <line x1="30" y1="31" x2="30" y2="66" stroke="#F5CF7A" strokeWidth="1" />
            <line x1="52" y1="31" x2="34" y2="66" stroke="#F5CF7A" strokeWidth="1" />
            <rect x="20" y="66" width="20" height="20" rx="3" fill="#0B1124" stroke="#E8BE5A" strokeWidth="1.8" />
            <line x1="30" y1="66" x2="30" y2="86" stroke="#F5CF7A" strokeWidth="1.5" />
            <line x1="20" y1="76" x2="40" y2="76" stroke="#F5CF7A" strokeWidth="1.5" />
          </g>
        )}

        {/* Clickable summit hotspot */}
        <circle
          cx="180"
          cy="60"
          r="30"
          fill="transparent"
          className="cursor-pointer"
          onClick={onSummitTap}
        />
      </svg>
    </div>
  );
}

export function EiffelTowerSection() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneHandleRef = useRef<EiffelTowerHandle | null>(null);
  const fallbackDropSeqRef = useRef(0);
  const fallbackGiftQueueRef = useRef<RoyalGiftBox[]>([]);

  const [sparkleOn, setSparkleOn] = useState(true);
  const [droppedCount, setDroppedCount] = useState(0);
  const [unlockedCount, setUnlockedCount] = useState(0);
  const [activeGift, setActiveGift] = useState<RoyalGiftBox | null>(null);
  const [webglFallback, setWebglFallback] = useState(false);

  const callbacksRef = useRef<EiffelTowerCallbacks>({
    onSparkleChange: (next) => {
      setSparkleOn(next);
      if (next) celebrationAudio.playIgniteCore();
      else celebrationAudio.playLuxuryClick();
    },
    onGiftDropped: (totalDropped) => {
      celebrationAudio.playBirdCatch();
      setDroppedCount(totalDropped);
    },
    onGiftUnlocked: (gift, totalUnlocked) => {
      celebrationAudio.playPaperBlastPop();
      setUnlockedCount(totalUnlocked);
      setActiveGift(gift);
    },
  });

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const handle = mountEiffelTowerScene(mount, callbacksRef, () => {
      setWebglFallback(true);
    });
    if (!handle) {
      setWebglFallback(true);
      return;
    }
    sceneHandleRef.current = handle;
    return () => {
      handle.dispose();
      sceneHandleRef.current = null;
    };
  }, []);

  const handleToggleSparkle = () => {
    if (sceneHandleRef.current && !webglFallback) {
      sceneHandleRef.current.toggleSparkle();
      return;
    }
    setSparkleOn((prev) => {
      const next = !prev;
      if (next) celebrationAudio.playIgniteCore();
      else celebrationAudio.playLuxuryClick();
      return next;
    });
  };

  const handleDropGift = () => {
    if (sceneHandleRef.current && !webglFallback) {
      sceneHandleRef.current.dropTowerGift();
      return;
    }
    const existingCount = fallbackDropSeqRef.current;
    fallbackDropSeqRef.current += 1;
    const gift = createRoyalGift(existingCount);
    fallbackGiftQueueRef.current.push(gift);
    celebrationAudio.playBirdCatch();
    setDroppedCount(fallbackDropSeqRef.current);
  };

  const handleUnlockLatestGift = () => {
    if (sceneHandleRef.current && !webglFallback) {
      sceneHandleRef.current.unlockLatestGift();
      return;
    }
    const pending = fallbackGiftQueueRef.current.pop();
    const gift = pending ?? createRoyalGift(Math.max(0, droppedCount - 1));
    celebrationAudio.playPaperBlastPop();
    setUnlockedCount((prev) => prev + 1);
    setActiveGift(gift);
  };

  return (
    <section
      id="celebration-game"
      aria-label="Light up the 2027 Celebration"
      className="mx-auto w-full max-w-4xl py-10 sm:py-14"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="royal-glass rounded-3xl p-5 sm:p-8">
        <div className="flex flex-col items-center text-center">
          <h2 className="prism-gold-text font-[family-name:var(--font-regal)] text-2xl font-semibold tracking-[0.02em] sm:text-4xl">
            Light up the 2027 Celebration
          </h2>
          <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-[#E3DBC7] sm:text-sm">
            Drag gently to orbit the Paris Eiffel Tower beneath its rotating golden searchlights. Tap the summit or Drop Tower Gift to float down a luxury black-and-gold gift box by golden silk parachute.
          </p>

          {/* Grand Luxury 3D Celestial Gold Chrono-Dial Centerpiece */}
          <CelestialChronoDial />

          {/* Crisp unboxed live counters */}
          <div
            className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs font-medium text-[#E3DBC7] sm:text-sm"
            aria-live="polite"
          >
            <span data-testid="drop-counter" className="text-[#F5DCA0]">{formatDropCounter(droppedCount)}</span>
            <span aria-hidden="true" className="text-[#F5DCA0]/45">·</span>
            <span data-testid="gift-counter" className="text-[#F5DCA0]">{formatUnlockedGiftCounter(unlockedCount)}</span>
            <span aria-hidden="true" className="text-[#F5DCA0]/45">·</span>
            <span>{sparkleOn ? 'Champagne sparkle live' : 'Warm Paris glow'}</span>
          </div>
        </div>

        {/* Grand Three.js 3D Architectural Paris Eiffel Tower Viewport (with graceful SVG fallback) */}
        <div className="relative mt-5 h-[430px] w-full overflow-hidden rounded-2xl border border-[#F5DCA0]/34 bg-gradient-to-b from-[#070E29] via-[#0F1B4A] to-[#1C1647] shadow-inner sm:h-[520px]">
          <div
            ref={mountRef}
            data-testid="eiffel-tower-canvas"
            data-sparkle-on={String(sparkleOn)}
            data-drop-count={droppedCount}
            data-gift-count={unlockedCount}
            className={webglFallback ? 'hidden' : 'h-full w-full touch-none'}
          />
          {webglFallback && (
            <EiffelTowerSvgFallback
              sparkleOn={sparkleOn}
              droppedCount={droppedCount}
              onSummitTap={handleDropGift}
            />
          )}
        </div>

        {/* Crisp formal controls */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={handleToggleSparkle}
            aria-pressed={sparkleOn}
            className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-semibold transition-all ${
              sparkleOn
                ? 'border-[#FFF3CC] bg-gradient-to-b from-[#FFF0C4] to-[#CE9D32] text-[#090E1D]'
                : 'border-[#F5DCA0]/55 bg-[#162350] text-[#FAF6EE] hover:bg-[#1F316E]'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>{sparkleOn ? 'Champagne Sparkle' : 'Ignite Sparkle'}</span>
          </button>

          <button
            type="button"
            onClick={handleDropGift}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-gradient-to-b from-[#FFF0C4] via-[#E8BE5A] to-[#B88625] px-5 py-1.5 text-xs font-semibold text-[#090E1D] transition-transform hover:scale-[1.02] active:scale-95"
          >
            <Gift className="h-3.5 w-3.5" />
            <span>Drop Tower Gift</span>
          </button>

          {droppedCount > 0 && (
            <button
              type="button"
              onClick={handleUnlockLatestGift}
              className="min-h-[42px] rounded-full border border-[#FFF2C9]/65 bg-[#20326D] px-4 py-1.5 text-xs font-medium text-[#FFF6DE] transition-colors hover:bg-[#2A418C]"
            >
              Unlock Gift
            </button>
          )}
        </div>

        {/* Formal dark-glass gold-foil revealed 2027 blessing */}
        {activeGift && (
          <div
            role="region"
            aria-live="polite"
            className="card-reveal dark-foil-card mx-auto mt-5 max-w-lg rounded-2xl px-6 py-5 text-center"
          >
            <p className="font-[family-name:var(--font-display)] text-[11px] font-semibold tracking-[0.2em] text-[#E8BE5A]">
              {activeGift.blessing.tagline}
            </p>
            <h3 className="mt-1.5 font-[family-name:var(--font-regal)] text-lg font-semibold tracking-wide text-[#FFF1C8] sm:text-xl">
              {activeGift.blessing.title}
            </h3>
            <div className="gold-hairline mx-auto my-3 h-px w-20" />
            <p className="font-[family-name:var(--font-editorial)] text-lg italic leading-relaxed text-[#FFF2CE] sm:text-xl">
              “{activeGift.blessing.english}”
            </p>
            <button
              type="button"
              onClick={() => {
                celebrationAudio.playLuxuryClick();
                setActiveGift(null);
              }}
              className="mt-4 min-h-[38px] rounded-full border border-[#F5DCA0]/45 bg-[#162350] px-5 py-1.5 text-xs font-medium text-[#F5DCA0] transition-colors hover:bg-[#213370]"
            >
              Close Blessing
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
