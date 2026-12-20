import { useEffect, useId, useRef, useState } from 'react';
import { Bell, BellOff } from 'lucide-react';
import {
  ChronoDialProgress,
  computeChronoDialProgress,
} from '../utils/celebrationGame';
import { celebrationAudio } from '../audio/celebrationAudio';

interface DialUnit {
  id: 'days' | 'hours' | 'minutes' | 'seconds';
  label: string;
  value: number;
  progress: number;
  pulseKey: number;
  orbitClass: string;
  accentHighlight?: boolean;
}

const RING_RADIUS = 56;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;
const TICK_INDICES = Array.from({ length: 60 }, (_, i) => i);

/**
 * Grand luxury 3D Celestial Gold Chrono-Dial centerpiece countdown timer:
 * - Four large circular gold-rimmed frosted glass medallions (Days, Hours, Minutes, Seconds)
 * - Smooth 60fps real-time rotating champagne-gold progress rings with orbiting pearl jewel beads
 * - Large, bold glowing serif numerals with subtle second-by-second ticking chime wave animation
 * - Optional whisper-soft acoustic tick sound toggle (defaults OFF for serene first impression)
 */
export function CelestialChronoDial() {
  const gradId = useId().replace(/:/g, '');
  const [dial, setDial] = useState<ChronoDialProgress>(() => computeChronoDialProgress());
  const [tickSoundOn, setTickSoundOn] = useState(false);

  const lastSecondRef = useRef<number>(dial.seconds);
  const tickSoundRef = useRef<boolean>(tickSoundOn);
  tickSoundRef.current = tickSoundOn;

  useEffect(() => {
    let rafId = 0;
    const update = () => {
      const next = computeChronoDialProgress(Date.now());
      setDial(next);

      if (!next.isArrived && next.seconds !== lastSecondRef.current) {
        lastSecondRef.current = next.seconds;
        if (tickSoundRef.current) {
          // Ultra-soft acoustic glass/harp tick on every second rollover
          const tone = next.seconds === 0 ? 783.99 : next.seconds % 10 === 0 ? 659.25 : 523.25;
          celebrationAudio.playGlassChime(tone);
        }
      }
      rafId = window.requestAnimationFrame(update);
    };

    rafId = window.requestAnimationFrame(update);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const pad = (n: number) => String(n).padStart(2, '0');

  if (dial.isArrived) {
    return (
      <div
        data-testid="countdown-2027"
        aria-label="Countdown to 2027"
        className="chrono-medallion mx-auto mt-6 inline-flex items-center gap-3 rounded-full border border-[#F5CF7A]/60 px-8 py-4"
      >
        <span className="prism-gold-text font-[family-name:var(--font-regal)] text-2xl font-bold tracking-[0.14em] sm:text-3xl">
          WELCOME TO 2027
        </span>
      </div>
    );
  }

  const units: DialUnit[] = [
    {
      id: 'days',
      label: 'DAYS',
      value: dial.days,
      progress: dial.daysProgress,
      pulseKey: dial.days,
      orbitClass: 'chrono-orbit-ccw',
    },
    {
      id: 'hours',
      label: 'HOURS',
      value: dial.hours,
      progress: dial.hoursProgress,
      pulseKey: dial.hours,
      orbitClass: 'chrono-orbit-cw',
    },
    {
      id: 'minutes',
      label: 'MINUTES',
      value: dial.minutes,
      progress: dial.minutesProgress,
      pulseKey: dial.minutes,
      orbitClass: 'chrono-orbit-ccw',
    },
    {
      id: 'seconds',
      label: 'SECONDS',
      value: dial.seconds,
      progress: dial.secondsProgress,
      pulseKey: dial.seconds,
      orbitClass: 'chrono-orbit-cw',
      accentHighlight: true,
    },
  ];

  return (
    <div
      data-testid="countdown-2027"
      aria-label="3D Celestial Gold Chrono-Dial Countdown to 2027"
      className="relative mx-auto mt-6 w-full max-w-3xl"
    >
      {/* Subtle celestial golden equator hairline linking the four medallions on desktop */}
      <div
        aria-hidden="true"
        className="gold-hairline pointer-events-none absolute top-1/2 right-8 left-8 hidden h-px -translate-y-4 sm:block"
      />

      {/* Grand 4-medallion row on desktop, crisp balanced 2×2 showcase on mobile */}
      <div className="grid grid-cols-2 place-items-center gap-x-4 gap-y-5 sm:grid-cols-4 sm:gap-5">
        {units.map((unit) => {
          const dashOffset = RING_CIRCUMFERENCE * (1 - unit.progress);
          const leadAngleRad = unit.progress * Math.PI * 2 - Math.PI / 2;
          const beadX = 70 + Math.cos(leadAngleRad) * RING_RADIUS;
          const beadY = 70 + Math.sin(leadAngleRad) * RING_RADIUS;

          return (
            <div
              key={unit.id}
              data-testid={`chrono-${unit.id}`}
              className="group relative flex h-[126px] w-[126px] items-center justify-center sm:h-[138px] sm:w-[138px] md:h-[154px] md:w-[154px]"
            >
              {/* Expanding golden chime pulse wave emitted every second/minute rollover */}
              <div
                key={`wave-${unit.pulseKey}`}
                aria-hidden="true"
                className={`pointer-events-none absolute inset-1 rounded-full border ${
                  unit.accentHighlight
                    ? 'chrono-tick-wave border-[#F5CF7A]/80 shadow-[0_0_24px_rgba(245,207,122,0.45)]'
                    : 'border-[#F5CF7A]/20 opacity-0'
                }`}
              />

              {/* Outer rotating etched celestial astrolabe ring */}
              <svg
                aria-hidden="true"
                viewBox="0 0 140 140"
                className={`pointer-events-none absolute inset-0 h-full w-full ${unit.orbitClass}`}
              >
                <circle
                  cx="70"
                  cy="70"
                  r="66"
                  fill="none"
                  stroke="rgba(245, 207, 122, 0.28)"
                  strokeWidth="0.9"
                  strokeDasharray="3 5"
                />
                {TICK_INDICES.map((i) => {
                  const isMajor = i % 5 === 0;
                  const angle = (i / 60) * Math.PI * 2;
                  const rOuter = 63.5;
                  const rInner = isMajor ? 59.5 : 61.2;
                  return (
                    <line
                      key={i}
                      x1={70 + Math.cos(angle) * rInner}
                      y1={70 + Math.sin(angle) * rInner}
                      x2={70 + Math.cos(angle) * rOuter}
                      y2={70 + Math.sin(angle) * rOuter}
                      stroke={isMajor ? 'rgba(255, 236, 180, 0.72)' : 'rgba(245, 207, 122, 0.28)'}
                      strokeWidth={isMajor ? 1.4 : 0.7}
                      strokeLinecap="round"
                    />
                  );
                })}
              </svg>

              {/* Glowing circular 3D gold-rimmed frosted glass medallion */}
              <div className="chrono-medallion relative flex h-[108px] w-[108px] flex-col items-center justify-center rounded-full sm:h-[118px] sm:w-[118px] md:h-[132px] md:w-[132px]">
                {/* Smooth curved sapphire crystal specular highlight arc */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-[9%] right-[18%] left-[18%] h-[28%] rounded-full bg-gradient-to-b from-white/18 to-transparent"
                />

                {/* Large, bold glowing champagne-gold serif numerals */}
                <span
                  key={`num-${unit.pulseKey}`}
                  className={`prism-gold-text chrono-number-glow font-[family-name:var(--font-regal)] text-[2.25rem] leading-none font-bold tabular-nums sm:text-[2.55rem] md:text-[2.95rem] ${
                    unit.accentHighlight ? 'chrono-digit-chime' : ''
                  }`}
                >
                  {pad(unit.value)}
                </span>

                <span className="mt-1.5 font-[family-name:var(--font-display)] text-[9.5px] font-semibold tracking-[0.22em] text-[#F5DCA0]/90 sm:text-[10.5px]">
                  {unit.label}
                </span>
              </div>

              {/* Animated smooth real-time rotating champagne-gold progress ring + orbiting jewel bead */}
              <svg
                aria-hidden="true"
                viewBox="0 0 140 140"
                className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
              >
                <defs>
                  <linearGradient id={`${gradId}-${unit.id}`} x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#FFF7DE" />
                    <stop offset="45%" stopColor="#F4CF76" />
                    <stop offset="100%" stopColor="#C48B22" />
                  </linearGradient>
                  <filter id={`${gradId}-glow-${unit.id}`} x="-30%" y="-30%" width="160%" height="160%">
                    <feGaussianBlur stdDeviation="2.2" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>

                {/* Recessed track ring */}
                <circle
                  cx="70"
                  cy="70"
                  r={RING_RADIUS}
                  fill="none"
                  stroke="rgba(245, 207, 122, 0.16)"
                  strokeWidth="3.2"
                />

                {/* Real-time glowing champagne-gold progress arc */}
                <circle
                  cx="70"
                  cy="70"
                  r={RING_RADIUS}
                  fill="none"
                  stroke={`url(#${gradId}-${unit.id})`}
                  strokeWidth={unit.accentHighlight ? '4' : '3.4'}
                  strokeLinecap="round"
                  strokeDasharray={RING_CIRCUMFERENCE}
                  strokeDashoffset={dashOffset}
                  transform="rotate(-90 70 70)"
                  filter={`url(#${gradId}-glow-${unit.id})`}
                />

                {/* Orbiting luminous gold-pearl crown marker riding the tip of the arc */}
                <circle
                  cx={beadX}
                  cy={beadY}
                  r={unit.accentHighlight ? '4.4' : '3.5'}
                  fill="#FFF8DF"
                  filter={`url(#${gradId}-glow-${unit.id})`}
                />
              </svg>
            </div>
          );
        })}
      </div>

      {/* Delicate optional acoustic chime tick switch */}
      <div className="mt-4 flex justify-center">
        <button
          type="button"
          data-testid="chrono-tick-toggle"
          aria-pressed={tickSoundOn}
          onClick={() => {
            const next = !tickSoundOn;
            setTickSoundOn(next);
            if (next) celebrationAudio.playGlassChime(659.25);
            else celebrationAudio.playLuxuryClick();
          }}
          className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full border px-3.5 py-1 text-[11px] font-medium tracking-wide transition-colors ${
            tickSoundOn
              ? 'border-[#FFF0C2]/80 bg-[#1F316D] text-[#FFF4CE]'
              : 'border-[#F5DCA0]/28 bg-[#0C1436]/75 text-[#E3DBC7]/85 hover:border-[#F5DCA0]/55 hover:text-[#FFF4CE]'
          }`}
        >
          {tickSoundOn ? <Bell className="h-3.5 w-3.5 text-[#F5CF7A]" /> : <BellOff className="h-3.5 w-3.5 opacity-75" />}
          <span>{tickSoundOn ? 'Chrono Chime On' : 'Chrono Chime Off'}</span>
        </button>
      </div>
    </div>
  );
}
