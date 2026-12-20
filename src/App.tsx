import { useCallback, useEffect, useRef, useState } from 'react';
import { Music2, VolumeX } from 'lucide-react';
import { celebrationAudio } from './audio/celebrationAudio';
import { CelebrationSkyCanvas, SkyCanvasHandle } from './components/CelebrationSkyCanvas';
import { EiffelTowerSection } from './components/EiffelTowerSection';
import { ErrorBoundary } from './components/ErrorBoundary';
import { RoyalCornerDecor } from './components/RoyalCornerDecor';
import { WaxSealedEnvelope } from './components/WaxSealedEnvelope';
import { WishStudioAndShare } from './components/WishStudioAndShare';
import {
  DEFAULT_GREETING,
  GreetingCardData,
  parseGreetingFromSearch,
  shouldAutoOpenFromSearch,
} from './utils/personalization';

export default function App() {
  const [greeting, setGreeting] = useState<GreetingCardData>(() =>
    typeof window !== 'undefined' ? parseGreetingFromSearch(window.location.search) : DEFAULT_GREETING
  );

  const [musicPlaying, setMusicPlaying] = useState(false);
  const [prismOn, setPrismOn] = useState(true);
  const [petalsOn, setPetalsOn] = useState(true);

  const skyCanvasRef = useRef<SkyCanvasHandle | null>(null);
  const autoOpenEnvelope =
    typeof window !== 'undefined' ? shouldAutoOpenFromSearch(window.location.search) : false;

  useEffect(() => {
    return () => {
      celebrationAudio.dispose();
    };
  }, []);

  const handleToggleMusic = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    const playing = celebrationAudio.toggleMusic();
    setMusicPlaying(playing);
  };

  const handleSkyClick = (e: React.MouseEvent<HTMLDivElement>) => {
    skyCanvasRef.current?.burstAt(e.clientX, e.clientY, true, true);
    celebrationAudio.playFireworkShimmer();
  };

  const handleEnvelopeOpened = useCallback(() => {
    skyCanvasRef.current?.launchMegaVolley();
    if (!celebrationAudio.isMusicPlaying()) {
      celebrationAudio.startMusic();
      setMusicPlaying(true);
    }
  }, []);

  const handlePrismStardust = () => {
    setPrismOn(true);
    skyCanvasRef.current?.launchPrismStardust();
    celebrationAudio.playFireworkShimmer();
  };

  const handleMegaSkyShots = () => {
    skyCanvasRef.current?.launchMegaVolley();
    celebrationAudio.playFireworkShimmer();
  };

  const handleSealWishes = useCallback((wishes: string[]) => {
    skyCanvasRef.current?.launchWishStars(wishes);
  }, []);

  const handleUpdateCard = useCallback((updated: GreetingCardData) => {
    setGreeting(updated);
    skyCanvasRef.current?.launchMegaVolley();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <div
      className="relative min-h-[100dvh] w-full overflow-x-hidden text-[#FAF6EE]"
      onClick={handleSkyClick}
    >
      {/* 1. Zero-click endless prism fireworks, champagne light waves & golden rose petals */}
      <CelebrationSkyCanvas
        prismOn={prismOn}
        petalsOn={petalsOn}
        canvasRefHandle={skyCanvasRef}
      />

      {/* Top corner swaying 3D Royal Gold Silk Tassels & crystal chandelier prisms */}
      <RoyalCornerDecor />

      {/* Minimal full-bleed palace header with authentic 'Play Music' toggle */}
      <header
        className="sticky top-0 z-40 w-full border-b border-[#E8BE5A]/22"
        style={{ backgroundColor: 'rgba(11, 21, 56, 0.88)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between px-5 py-3 sm:px-8">
          <a
            href="#envelope"
            className="prism-gold-text font-[family-name:var(--font-display)] text-sm font-semibold tracking-[0.22em] whitespace-nowrap shrink-0"
          >
            Lumière 2027
          </a>

          <button
            type="button"
            onClick={handleToggleMusic}
            aria-pressed={musicPlaying}
            aria-label={musicPlaying ? 'Pause Music' : 'Play Music'}
            className={`inline-flex min-h-[42px] items-center gap-2 rounded-full border px-4 py-2 text-xs font-medium tracking-wide whitespace-nowrap shrink-0 transition-colors ${
              musicPlaying
                ? 'border-[#FFF3CC] bg-gradient-to-b from-[#FFF0C4] via-[#E8BE5A] to-[#B88625] text-[#090E1D]'
                : 'border-[#E8BE5A]/45 bg-[#0C132B]/90 text-[#FAF6EE] hover:border-[#F5DCA0]'
            }`}
          >
            {musicPlaying ? (
              <>
                <VolumeX className="h-4 w-4" />
                <span>Pause Music</span>
              </>
            ) : (
              <>
                <Music2 className="h-4 w-4 text-[#F5CF7A]" />
                <span>Play Music</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* Main clean single-page flow */}
      <main className="relative z-10 mx-auto flex w-full max-w-5xl flex-col items-center px-5 sm:px-8">
        {/* 3. 3D Royal Velvet & Gold-Foil Envelope Opening */}
        <ErrorBoundary
          compact
          fallbackTitle="Your 2027 Royal Greeting"
          fallbackMessage="The 3D envelope scene could not load on this browser, so you can retry or continue reading the celebration below."
        >
          <WaxSealedEnvelope
            greeting={greeting}
            defaultOpen={autoOpenEnvelope}
            onEnvelopeOpened={handleEnvelopeOpened}
          />
        </ErrorBoundary>

        {/* 4. Hyper-Realistic 3D Architectural Paris Eiffel Tower & Parachute Gift Drop */}
        <ErrorBoundary
          compact
          fallbackTitle="2027 Paris Celebration"
          fallbackMessage="The 3D Eiffel Tower scene could not initialize on this device. Tap below to retry."
        >
          <EiffelTowerSection />
        </ErrorBoundary>

        {/* 5. Compact Dark-Glass Wish Studio, Effect Boosts & Personalization */}
        <WishStudioAndShare
          currentGreeting={greeting}
          prismOn={prismOn}
          petalsOn={petalsOn}
          onPrismStardust={handlePrismStardust}
          onMegaSkyShots={handleMegaSkyShots}
          onTogglePetals={() => setPetalsOn((v) => !v)}
          onSealWishes={handleSealWishes}
          onUpdateCard={handleUpdateCard}
        />
      </main>
    </div>
  );
}
