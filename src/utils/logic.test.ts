import test from 'node:test';
import assert from 'node:assert/strict';
import {
  sanitizeFirstName,
  sanitizeMessage,
  parseGreetingFromSearch,
  buildShareUrl,
} from './personalization';
import {
  computeAstrolabeGiftSlot,
  computeChimeOrbitPosition,
  computeChronoDialProgress,
  computeConstellationStarSlot,
  computeEiffelLandingSlot,
  computeJewelAttachPoint,
  computeParachuteSway,
  computePrismGiftSlot,
  computeTowerGiftSlot,
  createRoyalGift,
  eiffelLegThickness,
  eiffelOuterHalfSpan,
  formatChimeCounter,
  formatDropCounter,
  formatJewelCounter,
  formatOpenedGiftCounter,
  formatStarCounter,
  formatUnlockedGiftCounter,
  GEM_COLORS,
  getCountdown2027,
  getGemColor,
  PRISM_SHEEN_COLORS,
  sanitizeWishes,
  sliceTypewriterText,
} from './celebrationGame';
import {
  buildCrackleSchedule,
  generateBrownNoiseSamples,
  generatePinkNoiseSamples,
  generateWarmHallImpulse,
} from '../audio/foleyDsp';

test('sanitizeFirstName enforces first-name-only and strips digits/punctuation', () => {
  assert.equal(sanitizeFirstName('priya sharma 9876543210'), 'Priya');
  assert.equal(sanitizeFirstName('  123-456-7890 '), '');
  assert.equal(sanitizeFirstName('  123-456-7890 ', 'Friend'), 'Friend');
  assert.equal(sanitizeFirstName('Aarav Rao'), 'Aarav');
});

test('sanitizeMessage removes phone numbers while keeping greeting text', () => {
  const cleaned = sanitizeMessage('Happy 2027! Call +91 98765 43210 anytime');
  assert.equal(cleaned.includes('98765'), false);
  assert.equal(cleaned.includes('Happy 2027!'), true);
});

test('buildShareUrl and parseGreetingFromSearch roundtrip safely', () => {
  const url = buildShareUrl('https://example.com', '/', {
    to: 'priya',
    from: 'rahul patel',
    message: 'Shining wishes for 2027!',
  });
  const parsed = parseGreetingFromSearch(new URL(url).search);
  assert.equal(parsed.to, 'Priya');
  assert.equal(parsed.from, 'Rahul');
  assert.equal(parsed.message, 'Shining wishes for 2027!');
});

test('format counters handle singular and plural accurately', () => {
  assert.equal(formatChimeCounter(0), '0 chimes rung');
  assert.equal(formatChimeCounter(1), '1 chime rung');
  assert.equal(formatChimeCounter(4), '4 chimes rung');
  assert.equal(formatUnlockedGiftCounter(0), '0 gifts unlocked');
  assert.equal(formatUnlockedGiftCounter(1), '1 gift unlocked');
  assert.equal(formatUnlockedGiftCounter(3), '3 gifts unlocked');
  assert.equal(formatJewelCounter(0), '0 jewels set');
  assert.equal(formatJewelCounter(1), '1 jewel set');
  assert.equal(formatJewelCounter(5), '5 jewels set');
  assert.equal(formatOpenedGiftCounter(0), '0 gifts opened');
  assert.equal(formatOpenedGiftCounter(1), '1 gift opened');
  assert.equal(formatOpenedGiftCounter(2), '2 gifts opened');
  assert.equal(formatStarCounter(0), '0 stars woven');
  assert.equal(formatStarCounter(1), '1 star woven');
  assert.equal(formatStarCounter(6), '6 stars woven');
  assert.equal(formatDropCounter(0), '0 gifts dropped');
  assert.equal(formatDropCounter(1), '1 gift dropped');
  assert.equal(formatDropCounter(3), '3 gifts dropped');
});

test('gem palette, prism sheen, royal gift blessings, and typewriter work cleanly', () => {
  assert.equal(GEM_COLORS.length, 5);
  assert.equal(PRISM_SHEEN_COLORS.length, 7);
  const emerald = getGemColor('emerald');
  assert.equal(emerald.id, 'emerald');
  assert.ok(emerald.chimeFreq > 0);

  const gift = createRoyalGift(0);
  assert.equal(gift.opened, false);
  assert.ok(gift.blessing.english.length > 0);

  assert.equal(sliceTypewriterText('Happy 2027', 0), '');
  assert.equal(sliceTypewriterText('Happy 2027', 5), 'Happy');
  assert.equal(sliceTypewriterText('Happy 2027', 50), 'Happy 2027');
});

test('getCountdown2027 computes remaining time and handles arrival cleanly', () => {
  const target = new Date(2027, 0, 1, 0, 0, 0, 0).getTime();
  const sample = getCountdown2027(target - (10 * 86400 + 5 * 3600 + 12 * 60 + 34) * 1000);
  assert.equal(sample.isArrived, false);
  assert.equal(sample.days, 10);
  assert.equal(sample.hours, 5);
  assert.equal(sample.minutes, 12);
  assert.equal(sample.seconds, 34);

  const arrived = getCountdown2027(target + 5000);
  assert.equal(arrived.isArrived, true);
  assert.equal(arrived.seconds, 0);

  const dial = computeChronoDialProgress(target - (11 * 86400 + 12 * 3600 + 30 * 60 + 15.5) * 1000);
  assert.equal(dial.isArrived, false);
  assert.equal(dial.days, 11);
  assert.equal(dial.hours, 12);
  assert.equal(dial.minutes, 30);
  assert.equal(dial.seconds, 15);
  assert.ok(dial.daysProgress > 0.5 && dial.daysProgress < 1);
  assert.ok(dial.hoursProgress > 0.4 && dial.hoursProgress < 0.6);
  assert.ok(dial.minutesProgress > 0.4 && dial.minutesProgress < 0.6);
  assert.ok(dial.secondsProgress > 0.7 && dial.secondsProgress < 0.8);

  const dialDone = computeChronoDialProgress(target + 1000);
  assert.equal(dialDone.isArrived, true);
  assert.equal(dialDone.secondsProgress, 1);
});

test('astrolabe chime orbit, gift drop slots, and wishes sanitizer stay clean', () => {
  const c0 = computeChimeOrbitPosition(0);
  const c1 = computeChimeOrbitPosition(1);
  assert.notEqual(c0.x, c1.x);
  assert.ok(Math.abs(c0.y - 2.55) < 1.2);

  const g0 = computeAstrolabeGiftSlot(0);
  const g1 = computeAstrolabeGiftSlot(1);
  assert.notEqual(g0.x, g1.x);

  const t0 = computeTowerGiftSlot(0);
  const t1 = computeTowerGiftSlot(1);
  assert.notEqual(t0.x, t1.x);

  const j0 = computeJewelAttachPoint(0);
  const j2 = computeJewelAttachPoint(2);
  const jWrap = computeJewelAttachPoint(10);
  assert.equal(j0.target, 'sculpture');
  assert.equal(j2.target, 'tower');
  assert.notEqual(j0.x, jWrap.x);

  const s0 = computeConstellationStarSlot(0);
  const s1 = computeConstellationStarSlot(1);
  const s2 = computeConstellationStarSlot(2);
  assert.notEqual(s0.x, s1.x);
  assert.notEqual(s1.y, s2.y);
  assert.ok(Math.hypot(s0.x, s0.z) >= 1.2);

  const p0 = computePrismGiftSlot(0);
  const p1 = computePrismGiftSlot(1);
  assert.notEqual(p0.x, p1.x);
  assert.equal(computePrismGiftSlot(5).x, p0.x);

  // Eiffel Tower authentic sweeping concave profile & parachute drop helpers
  const baseSpan = eiffelOuterHalfSpan(0);
  const firstDeck = eiffelOuterHalfSpan(0.225);
  const secondDeck = eiffelOuterHalfSpan(0.464);
  const summitSpan = eiffelOuterHalfSpan(1);
  assert.ok(baseSpan > firstDeck && firstDeck > secondDeck && secondDeck > summitSpan);
  assert.ok(summitSpan > 0.15 && summitSpan < 0.32);
  assert.ok(eiffelLegThickness(0) > eiffelLegThickness(0.5));
  assert.ok(eiffelLegThickness(0.5) > eiffelLegThickness(1));

  const e0 = computeEiffelLandingSlot(0);
  const e1 = computeEiffelLandingSlot(1);
  assert.notEqual(e0.x, e1.x);
  assert.ok(Math.hypot(e0.x, e0.z) > 2.3); // clears base piers cleanly

  const swayA = computeParachuteSway(0.5, 0);
  const swayB = computeParachuteSway(2.0, 0);
  assert.notEqual(swayA.offsetX, swayB.offsetX);
  assert.ok(Math.abs(swayA.tiltZ) <= 0.25);

  const wishes = sanitizeWishes(['  Peace  ', '', 'Bold travel', 'Joyful home', 'Extra ignored']);
  assert.deepEqual(wishes, ['Peace', 'Bold travel', 'Joyful home']);
});

test('acoustic Foley DSP generates normalized pink/brown noise, decaying hall IR, and crackle schedules', () => {
  const pink = generatePinkNoiseSamples(1024);
  assert.equal(pink.length, 1024);
  assert.ok(pink.every((v) => Number.isFinite(v) && Math.abs(v) <= 1.0));

  const brown = generateBrownNoiseSamples(1024);
  assert.equal(brown.length, 1024);
  assert.ok(brown.every((v) => Number.isFinite(v) && Math.abs(v) <= 1.0));

  const ir = generateWarmHallImpulse(22050, 1.0);
  assert.equal(ir.left.length, 22050);
  assert.equal(ir.right.length, 22050);
  // Confirm tail energy decays cleanly relative to early hall energy
  const earlyEnergy = ir.left.slice(200, 2200).reduce((s, v) => s + v * v, 0);
  const tailEnergy = ir.left.slice(18000, 20000).reduce((s, v) => s + v * v, 0);
  assert.ok(earlyEnergy > tailEnergy);

  const crackles = buildCrackleSchedule(12, 1.2);
  assert.equal(crackles.length, 12);
  assert.ok(crackles[0].delaySec <= crackles[11].delaySec);
  assert.ok(crackles.every((c) => c.freqHz >= 1400 && c.gain > 0));
});
