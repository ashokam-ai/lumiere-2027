import { useEffect, useRef, useState } from 'react';
import { Eye, RotateCcw } from 'lucide-react';
import { sliceTypewriterText } from '../utils/celebrationGame';
import { GreetingCardData } from '../utils/personalization';
import { celebrationAudio } from '../audio/celebrationAudio';
import { mountRoyalEnvelopeScene, RoyalEnvelopeHandle } from '../three/royalEnvelopeScene';

interface WaxSealedEnvelopeProps {
  greeting: GreetingCardData;
  defaultOpen?: boolean;
  onEnvelopeOpened?: () => void;
}

export function WaxSealedEnvelope({
  greeting,
  defaultOpen = false,
  onEnvelopeOpened,
}: WaxSealedEnvelopeProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneHandleRef = useRef<RoyalEnvelopeHandle | null>(null);
  const onOpenedRef = useRef(onEnvelopeOpened);
  onOpenedRef.current = onEnvelopeOpened;

  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [showGlassCard, setShowGlassCard] = useState(defaultOpen);
  const [typedCount, setTypedCount] = useState(0);
  const [replayToken, setReplayToken] = useState(0);
  const [webglFallback, setWebglFallback] = useState(false);

  const fullMessage = greeting.message;

  const handleOpen = () => {
    setIsOpen(true);
    sceneHandleRef.current?.open();
    celebrationAudio.playEnvelopeOpen();
    onOpenedRef.current?.();
  };

  const handleClose = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    setShowGlassCard(false);
    setIsOpen(false);
    setTypedCount(0);
    sceneHandleRef.current?.close();
    celebrationAudio.playLuxuryClick();
  };

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const handle = mountRoyalEnvelopeScene(
      mount,
      defaultOpen,
      () => {
        handleOpen();
      },
      () => {
        setWebglFallback(true);
      }
    );
    if (!handle) {
      setWebglFallback(true);
      return;
    }
    sceneHandleRef.current = handle;
    return () => {
      handle.dispose();
      sceneHandleRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!isOpen) {
      setShowGlassCard(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setShowGlassCard(true);
    }, defaultOpen ? 100 : 760);
    return () => window.clearTimeout(timer);
  }, [isOpen, defaultOpen]);

  useEffect(() => {
    if (!showGlassCard) {
      setTypedCount(0);
      return;
    }
    setTypedCount(0);
    let idx = 0;
    const intervalId = window.setInterval(() => {
      idx += 1;
      setTypedCount(idx);
      if (idx >= fullMessage.length) {
        window.clearInterval(intervalId);
      }
    }, 30);
    return () => window.clearInterval(intervalId);
  }, [showGlassCard, fullMessage, replayToken]);

  const handleButtonOpen = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (!isOpen) handleOpen();
  };

  const handleReplayTyping = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    setReplayToken((prev) => prev + 1);
    celebrationAudio.playLuxuryClick();
  };

  const handleShowWholeNote = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    setTypedCount(fullMessage.length);
    celebrationAudio.playLuxuryClick();
  };

  const displayedText = sliceTypewriterText(fullMessage, typedCount);
  const isFinishedTyping = typedCount >= fullMessage.length;

  return (
    <section
      id="envelope"
      aria-label="3D Royal Velvet & Gold-Foil Envelope"
      className="relative mx-auto flex w-full max-w-3xl flex-col items-center pt-5 pb-10 text-center sm:pt-8 sm:pb-14"
      onClick={(e) => e.stopPropagation()}
    >
      <p className="font-[family-name:var(--font-script)] text-3xl leading-snug tracking-wide text-[#F9E3A6] drop-shadow-[0_2px_12px_rgba(245,207,122,0.3)] sm:text-4xl">
        For {greeting.to}
      </p>

      <h1
        className="prism-gold-text mt-1 font-[family-name:var(--font-regal)] text-3xl font-semibold tracking-[0.02em] sm:text-5xl"
        style={{ textWrap: 'balance' }}
      >
        Something extraordinary for 2027 just arrived
      </h1>

      <p className="mt-2 font-[family-name:var(--font-script)] text-2xl tracking-wide text-[#EAD8B0] sm:text-3xl">
        With love from {greeting.from}
      </p>

      <p className="mt-1.5 text-xs tracking-[0.14em] uppercase text-[#E3DBC7]/85 sm:text-xs">
        {isOpen
          ? 'The golden ribbons untied — your gold-foil 2027 note awaits below'
          : 'Tap the seal to open'}
      </p>

      {/* Isolated Three.js WebGL Stage (with graceful sapphire-velvet SVG fallback) */}
      <div className="relative mt-4 h-[310px] w-full max-w-[700px] sm:h-[365px]">
        <div
          ref={mountRef}
          data-testid="royal-envelope-canvas"
          data-envelope-open={String(isOpen)}
          className={webglFallback ? 'hidden' : 'h-full w-full'}
        />
        {webglFallback && (
          <div
            data-testid="royal-envelope-fallback"
            className="flex h-full w-full items-center justify-center px-3"
          >
            <div className="relative flex h-[250px] w-full max-w-[440px] flex-col items-center justify-center overflow-hidden rounded-2xl border border-[#E8BE5A]/65 bg-gradient-to-br from-[#121D47] via-[#0B122E] to-[#1A133C] shadow-[0_24px_60px_rgba(4,8,24,0.68),inset_0_1px_0_rgba(255,240,196,0.28)] sm:h-[285px]">
              {/* Inner gold-foil double hairline frame */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-3 rounded-xl border border-[#E8BE5A]/38"
              />

              {/* Subtle envelope diagonal velvet flap SVG */}
              <svg
                viewBox="0 0 440 285"
                className={`pointer-events-none absolute inset-0 h-full w-full transition-transform duration-700 ${
                  isOpen ? '-translate-y-4 opacity-55' : 'opacity-100'
                }`}
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="envFlapGold" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#FFF0C4" stopOpacity="0.85" />
                    <stop offset="50%" stopColor="#D4A33A" stopOpacity="0.7" />
                    <stop offset="100%" stopColor="#8F6520" stopOpacity="0.85" />
                  </linearGradient>
                  <linearGradient id="envVelvetFlap" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#1E2F6B" stopOpacity="0.92" />
                    <stop offset="100%" stopColor="#0D1638" stopOpacity="0.88" />
                  </linearGradient>
                </defs>
                {/* Bottom & side fold lines */}
                <path d="M0 285 L220 142 L440 285" fill="none" stroke="url(#envFlapGold)" strokeWidth="1.6" strokeOpacity="0.45" />
                {/* Top velvet triangle flap */}
                <path
                  d={isOpen ? 'M0 0 L220 58 L440 0 Z' : 'M0 0 L220 162 L440 0 Z'}
                  fill="url(#envVelvetFlap)"
                  stroke="url(#envFlapGold)"
                  strokeWidth="2"
                />
                {/* Golden silk horizontal ribbon */}
                {!isOpen && (
                  <rect x="0" y="137" width="440" height="10" fill="url(#envFlapGold)" opacity="0.58" />
                )}
              </svg>

              {/* Interactive embossed liquid-gold 2027 starburst seal */}
              <button
                type="button"
                onClick={handleButtonOpen}
                aria-label={isOpen ? 'Envelope opened' : 'Tap the 2027 gold seal to open'}
                className={`relative z-10 flex h-24 w-24 items-center justify-center rounded-full border-2 border-[#FFF2C9] bg-gradient-to-br from-[#FFF1C4] via-[#E1B24B] to-[#9E7020] shadow-[0_0_32px_rgba(245,207,122,0.52),inset_0_2px_6px_rgba(255,250,230,0.75)] transition-all duration-500 ${
                  isOpen ? 'scale-75 opacity-60' : 'hover:scale-105 active:scale-95'
                }`}
              >
                <span className="flex h-20 w-20 flex-col items-center justify-center rounded-full border border-[#7D5514]/55 bg-gradient-to-b from-[#FCE6A6] via-[#D8A53E] to-[#A67622]">
                  <span className="font-[family-name:var(--font-display)] text-lg font-bold tracking-[0.12em] text-[#1D1508]">
                    2027
                  </span>
                  <span className="mt-0.5 text-[9px] font-semibold tracking-[0.22em] uppercase text-[#3A280A]">
                    Royal
                  </span>
                </span>
              </button>
            </div>
          </div>
        )}
      </div>

      {!isOpen && (
        <button
          type="button"
          onClick={handleButtonOpen}
          className="mt-2 inline-flex min-h-[46px] items-center justify-center rounded-full bg-gradient-to-b from-[#FFF0C4] via-[#E8BE5A] to-[#B88625] px-8 py-2.5 text-sm font-semibold tracking-wide text-[#090E1D] shadow-[0_10px_30px_rgba(232,190,90,0.34)] transition-transform hover:scale-[1.02] active:scale-95"
        >
          Tap the Seal to Open
        </button>
      )}

      {/* Dark-Glass Card with Glowing Gold-Foil Text (Zero White Paper!) */}
      {showGlassCard && (
        <article
          data-testid="dark-glass-greeting-card"
          className="card-reveal dark-foil-card relative z-20 -mt-2 w-full max-w-[560px] rounded-2xl px-6 py-6 text-left sm:px-8 sm:py-7"
          aria-live="polite"
        >
          <div className="flex items-baseline justify-between border-b border-[#E8BE5A]/30 pb-2.5">
            <span className="font-[family-name:var(--font-editorial)] text-lg font-medium italic text-[#F5DCA0] sm:text-xl">
              Dear {greeting.to},
            </span>
            <span className="font-[family-name:var(--font-display)] text-xs font-semibold tracking-[0.22em] text-[#E8BE5A]">
              2027
            </span>
          </div>

          <p className="mt-4 min-h-[86px] font-[family-name:var(--font-editorial)] text-xl italic leading-relaxed font-medium text-[#FFF4D4] sm:text-2xl">
            {displayedText}
            {!isFinishedTyping && (
              <span
                className="caret-blink ml-0.5 inline-block h-5 w-[2px] translate-y-0.5 bg-[#F5CF7A]"
                aria-hidden="true"
              />
            )}
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#E8BE5A]/22 pt-4">
            <p className="font-[family-name:var(--font-script)] text-2xl leading-none text-[#F9E3A6] sm:text-3xl">
              With love from {greeting.from}
            </p>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleReplayTyping}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#F5DCA0]/45 bg-[#111B36]/90 px-3.5 py-1.5 text-xs font-medium text-[#F5DCA0] transition-colors hover:bg-[#1B2B54]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Type it again</span>
              </button>
              {!isFinishedTyping && (
                <button
                  type="button"
                  onClick={handleShowWholeNote}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#E8BE5A]/55 bg-[#1A284C]/90 px-3.5 py-1.5 text-xs font-medium text-[#FFF2CE] transition-colors hover:bg-[#243766]"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>Show whole note</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleClose}
                className="inline-flex min-h-[38px] items-center rounded-full border border-[#FAF6EE]/20 px-3.5 py-1.5 text-xs font-medium text-[#D6CEB9] transition-colors hover:border-[#F5DCA0]/45 hover:text-[#FAF6EE]"
              >
                Close
              </button>
            </div>
          </div>
        </article>
      )}
    </section>
  );
}
