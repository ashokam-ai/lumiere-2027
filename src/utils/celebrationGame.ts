export interface GemColorOption {
  id: string;
  label: string;
  shortLabel: string;
  hex: string;
  glow: string;
  chimeFreq: number;
}

export interface ResolutionBlessing {
  id: string;
  title: string;
  tagline: string;
  english: string;
}

export interface RoyalGiftBox {
  id: string;
  slotIndex: number;
  opened: boolean;
  blessing: ResolutionBlessing;
  ribbonHex: string;
}

export interface Countdown2027 {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isArrived: boolean;
}

export interface ChronoDialProgress {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  daysProgress: number; // [0..1] remaining arc inside 30/365-day golden sweep
  hoursProgress: number; // [0..1] smooth continuous 24h ring
  minutesProgress: number; // [0..1] smooth continuous 60m ring
  secondsProgress: number; // [0..1] smooth continuous 60s ring
  isArrived: boolean;
}

/**
 * Luxury gem palette for 3D energy orbs & golden clock-chime bells.
 * Strictly universal, secular, royal palace palette.
 */
export const GEM_COLORS: GemColorOption[] = [
  { id: 'champagne', label: 'Champagne Gold', shortLabel: 'Champagne', hex: '#F3CF78', glow: 'rgba(243, 207, 120, 0.72)', chimeFreq: 523.25 }, // C5
  { id: 'rose', label: 'Rose Diamond', shortLabel: 'Rose', hex: '#F29BB2', glow: 'rgba(242, 155, 178, 0.7)', chimeFreq: 587.33 }, // D5
  { id: 'emerald', label: 'Emerald', shortLabel: 'Emerald', hex: '#6CE0B3', glow: 'rgba(108, 224, 179, 0.7)', chimeFreq: 659.25 }, // E5
  { id: 'sapphire', label: 'Sapphire', shortLabel: 'Sapphire', hex: '#7DB8FF', glow: 'rgba(125, 184, 255, 0.7)', chimeFreq: 783.99 }, // G5
  { id: 'amethyst', label: 'Amethyst', shortLabel: 'Amethyst', hex: '#C79BFF', glow: 'rgba(199, 155, 255, 0.72)', chimeFreq: 880.0 }, // A5
];

/**
 * Unified pearlescent 7-spectrum diamond refraction palette (subtle prism sheen fused with champagne gold).
 */
export const PRISM_SHEEN_COLORS = [
  '#FFF6DC', // Diamond Pearl
  '#F5CF7A', // Champagne Gold
  '#F4B8C4', // Soft Rose Prism
  '#FFE2AA', // Warm Amber Opal
  '#B6EBD4', // Pale Emerald Mist
  '#B4D6FF', // Ice Sapphire
  '#D8C2FF', // Pearl Amethyst
];

/**
 * Universal secular Family Resolutions & 2027 Royal Blessings.
 */
export const ROYAL_GIFT_BLESSINGS: ResolutionBlessing[] = [
  {
    id: 'serene-presence',
    title: 'Resolution I · Quiet Presence',
    tagline: '2027 Royal Resolution',
    english: 'Protect unhurried evenings together around the table—phones away, laughter lingering, memories kept bright.',
  },
  {
    id: 'radiant-vitality',
    title: 'Resolution II · Radiant Health',
    tagline: '2027 Family Blessing',
    english: 'May every sunrise of 2027 bring calm breath, restful sleep, joyful movement, and lasting vitality for everyone you love.',
  },
  {
    id: 'bold-horizons',
    title: 'Resolution III · Bold Horizons',
    tagline: '2027 Golden Promise',
    english: 'Choose one dream deferred for years and take the first luminous step—may curiosity open extraordinary doors all year.',
  },
  {
    id: 'gratitude-ritual',
    title: 'Resolution IV · Daily Gratitude',
    tagline: '2027 Royal Resolution',
    english: 'Begin each week naming three quiet wins; watch ordinary days transform into an unforgettable golden chapter.',
  },
  {
    id: 'generous-warmth',
    title: 'Resolution V · Timeless Kindness',
    tagline: '2027 Family Blessing',
    english: 'May your home radiate grace, warm hospitality, and the quiet confidence of people who truly cheer for one another.',
  },
];

export const GRAND_WISH_PHRASES = [
  'Happy 2027',
  'Pure Brilliance',
  'Timeless Joy',
  'Golden Horizons',
  'Peace & Radiance',
  'Extraordinary Year',
];

const GIFT_RIBBONS = ['#EFC663', '#E8A0B4', '#86C4FF', '#73E0B8', '#CCA6FF'];

export function getGemColor(colorId: string): GemColorOption {
  return GEM_COLORS.find((c) => c.id === colorId) ?? GEM_COLORS[0];
}

export function formatChimeCounter(count: number): string {
  const safe = Math.max(0, Math.floor(count));
  return `${safe} ${safe === 1 ? 'chime' : 'chimes'} rung`;
}

export function formatJewelCounter(count: number): string {
  const safe = Math.max(0, Math.floor(count));
  return `${safe} ${safe === 1 ? 'jewel' : 'jewels'} set`;
}

export function formatStarCounter(count: number): string {
  const safe = Math.max(0, Math.floor(count));
  return `${safe} ${safe === 1 ? 'star' : 'stars'} woven`;
}

export function formatUnlockedGiftCounter(count: number): string {
  const safe = Math.max(0, Math.floor(count));
  return `${safe} ${safe === 1 ? 'gift' : 'gifts'} unlocked`;
}

export function formatOpenedGiftCounter(count: number): string {
  const safe = Math.max(0, Math.floor(count));
  return `${safe} ${safe === 1 ? 'gift' : 'gifts'} opened`;
}

export function formatDropCounter(count: number): string {
  const safe = Math.max(0, Math.floor(count));
  return `${safe} ${safe === 1 ? 'gift' : 'gifts'} dropped`;
}

export function createRoyalGift(existingCount: number): RoyalGiftBox {
  const blessing = ROYAL_GIFT_BLESSINGS[existingCount % ROYAL_GIFT_BLESSINGS.length];
  const ribbonHex = GIFT_RIBBONS[existingCount % GIFT_RIBBONS.length];
  return {
    id: `royal-gift-${existingCount + 1}`,
    slotIndex: existingCount,
    opened: false,
    blessing,
    ribbonHex,
  };
}

export function sliceTypewriterText(fullText: string, charCount: number): string {
  if (charCount <= 0) return '';
  if (charCount >= fullText.length) return fullText;
  return fullText.slice(0, charCount);
}

/**
 * Computes live countdown to midnight Jan 1, 2027 (local device time).
 */
export function getCountdown2027(nowMs: number = Date.now()): Countdown2027 {
  const targetMs = new Date(2027, 0, 1, 0, 0, 0, 0).getTime();
  const diff = targetMs - nowMs;
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isArrived: true };
  }
  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { days, hours, minutes, seconds, isArrived: false };
}

/**
 * Computes live countdown digits AND smooth sub-second progress ring fractions [0..1]
 * for the 3D Celestial Gold Chrono-Dial.
 */
export function computeChronoDialProgress(nowMs: number = Date.now()): ChronoDialProgress {
  const targetMs = new Date(2027, 0, 1, 0, 0, 0, 0).getTime();
  const diff = Math.max(0, targetMs - nowMs);
  if (diff <= 0) {
    return {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      daysProgress: 1,
      hoursProgress: 1,
      minutesProgress: 1,
      secondsProgress: 1,
      isArrived: true,
    };
  }
  const totalSecFloat = diff / 1000;
  const totalSeconds = Math.floor(totalSecFloat);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const secWithMs = totalSecFloat % 60;
  const minWithSec = (totalSecFloat / 60) % 60;
  const hrWithMin = (totalSecFloat / 3600) % 24;
  // Scale days ring smoothly inside final 30-day window so the golden arc looks richly filled & dramatic
  const dayCap = days > 30 ? 365 : 30;
  const daysProgress = Math.max(0.06, Math.min(1, 1 - Math.min(totalSecFloat / 86400, dayCap) / dayCap));

  return {
    days,
    hours,
    minutes,
    seconds,
    daysProgress: Number(daysProgress.toFixed(4)),
    hoursProgress: Number((1 - hrWithMin / 24).toFixed(4)),
    minutesProgress: Number((1 - minWithSec / 60).toFixed(4)),
    secondsProgress: Number((1 - secWithMs / 60).toFixed(4)),
    isArrived: false,
  };
}

/**
 * Computes evenly spaced orbital coordinates around the 3D crystal sphere for floating golden clock-chime bells.
 */
export function computeChimeOrbitPosition(index: number, radius = 2.15): { x: number; y: number; z: number; angle: number } {
  const goldenStep = 2.3999632; // golden angle radians for balanced 3D scatter
  const angle = index * goldenStep + 0.4;
  const r = radius + (index % 3) * 0.24;
  const y = 2.55 + ((index % 5) - 2) * 0.26;
  return {
    x: Number((Math.cos(angle) * r).toFixed(3)),
    y: Number(y.toFixed(3)),
    z: Number((Math.sin(angle) * (r * 0.72)).toFixed(3)),
    angle,
  };
}

/**
 * Computes grounded landing slots on the foreground rim of the antique golden astrolabe dais.
 */
export function computeAstrolabeGiftSlot(index: number): { x: number; z: number } {
  const slots = [
    { x: -1.45, z: 1.92 },
    { x: 1.48, z: 1.88 },
    { x: 0.02, z: 2.25 },
    { x: -2.25, z: 1.15 },
    { x: 2.28, z: 1.1 },
  ];
  return slots[index % slots.length];
}

/**
 * Computes curated luxury display coordinates for minimalist black-and-gold gift boxes
 * seated cleanly on the obsidian plinth rim beside the 3D Crystal Champagne Tower.
 */
export function computeTowerGiftSlot(index: number): { x: number; z: number } {
  const slots = [
    { x: -1.92, z: 1.32 },
    { x: 1.92, z: 1.28 },
    { x: -1.35, z: 1.92 },
    { x: 1.35, z: 1.92 },
    { x: 0.0, z: 2.12 },
  ];
  return slots[index % slots.length];
}

/**
 * Computes graceful deterministic jewel mounting points around the 3D Crystal Champagne Tower
 * and rotating diamond-faceted '2027' sculpture when triggered via button or keyboard.
 */
export function computeJewelAttachPoint(index: number): {
  target: 'sculpture' | 'tower';
  x: number;
  y: number;
  z: number;
} {
  const presets: Array<{ target: 'sculpture' | 'tower'; x: number; y: number; z: number }> = [
    { target: 'sculpture', x: -0.96, y: 0.34, z: 0.24 },
    { target: 'sculpture', x: 0.96, y: 0.32, z: 0.24 },
    { target: 'tower', x: 0.0, y: 1.92, z: 0.44 },
    { target: 'tower', x: -0.78, y: 1.28, z: 0.78 },
    { target: 'tower', x: 0.78, y: 1.28, z: 0.78 },
    { target: 'sculpture', x: -0.34, y: -0.36, z: 0.26 },
    { target: 'sculpture', x: 0.34, y: 0.36, z: -0.24 },
    { target: 'tower', x: -1.28, y: 0.62, z: 1.15 },
    { target: 'tower', x: 1.28, y: 0.62, z: 1.15 },
    { target: 'tower', x: 0.0, y: 0.62, z: 1.34 },
  ];
  const base = presets[index % presets.length];
  const ring = Math.floor(index / presets.length);
  if (ring === 0) return base;
  const angle = ring * 0.42;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return {
    target: base.target,
    x: Number((base.x * cos - base.z * sin).toFixed(3)),
    y: Number((base.y + ring * 0.06).toFixed(3)),
    z: Number((base.x * sin + base.z * cos).toFixed(3)),
  };
}

/**
 * Computes sculptural 3D constellation star coordinates orbiting around the Diamond Time-Prism
 * so weaving via button or keyboard produces an instant celestial geometry.
 */
export function computeConstellationStarSlot(index: number): { x: number; y: number; z: number } {
  const goldenRatioAngle = 2.3999632;
  const angle = index * goldenRatioAngle - 0.85;
  const layer = index % 3;
  const radius = 2.35 + layer * 0.48;
  const yOffsets = [1.05, 0.2, -0.78];
  const y = yOffsets[layer] + Math.sin(index * 1.4) * 0.24;
  return {
    x: Number((Math.cos(angle) * radius).toFixed(3)),
    y: Number(y.toFixed(3)),
    z: Number((Math.sin(angle) * radius * 0.52).toFixed(3)),
  };
}

/**
 * Computes poised foreground slots beneath the levitating diamond prism for dropped obsidian-and-gold cubes.
 */
export function computePrismGiftSlot(index: number): { x: number; z: number } {
  const slots = [
    { x: -2.05, z: 0.92 },
    { x: 2.05, z: 0.92 },
    { x: -1.15, z: 1.42 },
    { x: 1.15, z: 1.42 },
    { x: 0.0, z: 1.56 },
  ];
  return slots[index % slots.length];
}

/**
 * Pure architectural outer half-span profile for the Paris Eiffel Tower
 * matching real proportions (330m tall / 125m wide base, sweeping concave curve).
 * Input `t` is normalized structural height [0..1] from base piers (0) to summit collar (1).
 */
export function eiffelOuterHalfSpan(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  // Smooth authentic Eiffel sweeping exponential curve tuned to match
  // base=1.92, 1st floor (t=0.225)=1.10, 2nd floor (t=0.464)=0.64, summit (t=1.0)=0.21
  const raw = 1.79 * Math.exp(-3.12 * clamped) + 0.13;
  return Number(raw.toFixed(4));
}

/**
 * Leg radial box thickness at normalized height [0..1] so the four curved lattice piers
 * taper gracefully and fuse into the upper concave shaft above the 2nd floor deck.
 */
export function eiffelLegThickness(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return Number((0.54 * Math.exp(-2.35 * clamped) + 0.075).toFixed(4));
}

/**
 * Grounded landing spots in front of the Eiffel Tower's sweeping masonry piers
 * so parachute-dropped gift cubes never clip into the iron legs.
 */
export function computeEiffelLandingSlot(index: number): { x: number; z: number } {
  const slots = [
    { x: -1.55, z: 2.48 },
    { x: 1.55, z: 2.48 },
    { x: 0.0, z: 2.75 },
    { x: -2.65, z: 1.55 },
    { x: 2.65, z: 1.55 },
  ];
  return slots[index % slots.length];
}

/**
 * Gentle wind-sway pendulum kinematics for a descending silk parachute gift drop.
 */
export function computeParachuteSway(elapsed: number, phase = 0): {
  offsetX: number;
  offsetZ: number;
  tiltZ: number;
  tiltX: number;
} {
  const w1 = elapsed * 1.45 + phase;
  const w2 = elapsed * 0.92 + phase * 1.3;
  return {
    offsetX: Math.sin(w1) * 0.24,
    offsetZ: Math.cos(w2) * 0.16,
    tiltZ: -Math.cos(w1) * 0.16,
    tiltX: Math.sin(w2) * 0.09,
  };
}

/**
 * Filters up to 3 non-empty personal wishes for 2027 (safe length clamp).
 */
export function sanitizeWishes(rawWishes: string[]): string[] {
  return rawWishes
    .map((w) => w.replace(/\s+/g, ' ').trim().slice(0, 110))
    .filter((w) => w.length > 0)
    .slice(0, 3);
}
