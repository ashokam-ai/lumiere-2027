import { useState } from 'react';
import { Check, Copy, Sparkles, Star } from 'lucide-react';
import {
  buildShareUrl,
  GreetingCardData,
  sanitizeFirstName,
  sanitizeMessage,
} from '../utils/personalization';
import { sanitizeWishes } from '../utils/celebrationGame';
import { celebrationAudio } from '../audio/celebrationAudio';

interface WishStudioAndShareProps {
  currentGreeting: GreetingCardData;
  prismOn: boolean;
  petalsOn: boolean;
  onPrismStardust: () => void;
  onMegaSkyShots: () => void;
  onTogglePetals: () => void;
  onSealWishes: (wishes: string[]) => void;
  onUpdateCard: (updated: GreetingCardData) => void;
}

export function WishStudioAndShare({
  currentGreeting,
  prismOn,
  petalsOn,
  onPrismStardust,
  onMegaSkyShots,
  onTogglePetals,
  onSealWishes,
  onUpdateCard,
}: WishStudioAndShareProps) {
  const [wish1, setWish1] = useState('');
  const [wish2, setWish2] = useState('');
  const [wish3, setWish3] = useState('');
  const [sealedWishes, setSealedWishes] = useState<string[] | null>(null);
  const [wishError, setWishError] = useState<string | null>(null);

  const [toName, setToName] = useState(currentGreeting.to);
  const [fromName, setFromName] = useState(currentGreeting.from);
  const [message, setMessage] = useState(currentGreeting.message);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [cardError, setCardError] = useState<string | null>(null);

  const handleSealWishes = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = sanitizeWishes([wish1, wish2, wish3]);
    if (cleaned.length === 0) {
      setWishError('Write at least one wish to launch into the 2027 sky.');
      return;
    }
    setWishError(null);
    setSealedWishes(cleaned);
    onSealWishes(cleaned);
    celebrationAudio.playWishStarsLaunch();
  };

  const handleSubmitCard = (e: React.FormEvent) => {
    e.preventDefault();
    celebrationAudio.playLuxuryClick();
    const cleanTo = sanitizeFirstName(toName);
    const cleanFrom = sanitizeFirstName(fromName);
    const cleanMsg = sanitizeMessage(message);

    if (!cleanTo || !cleanFrom || !cleanMsg) {
      setCardError('Please enter a first name for To, From, and your message.');
      return;
    }
    setCardError(null);
    const updated: GreetingCardData = {
      to: cleanTo,
      from: cleanFrom,
      message: cleanMsg,
    };
    setToName(cleanTo);
    setFromName(cleanFrom);
    setMessage(cleanMsg);
    onUpdateCard(updated);

    const url = buildShareUrl(window.location.origin, window.location.pathname, updated);
    setShareUrl(url);
    setCopied(false);
    window.history.replaceState(null, '', url);
  };

  const handleCopyLink = async () => {
    celebrationAudio.playLuxuryClick();
    const targetUrl =
      shareUrl ??
      buildShareUrl(window.location.origin, window.location.pathname, {
        to: sanitizeFirstName(toName, currentGreeting.to),
        from: sanitizeFirstName(fromName, currentGreeting.from),
        message: sanitizeMessage(message, currentGreeting.message),
      });

    try {
      await navigator.clipboard.writeText(targetUrl);
      setCopied(true);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = targetUrl;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
    }
    window.setTimeout(() => setCopied(false), 3200);
  };

  return (
    <section
      id="wish-studio"
      aria-label="3 Wishes for 2027 and Personalize Card"
      className="mx-auto w-full max-w-3xl pt-4 pb-16"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="royal-glass rounded-3xl p-6 sm:p-9">
        {/* === Part A: Happy New Year 2027 + 3 Interactive Effect Boosts === */}
        <div className="text-center">
          <p className="font-[family-name:var(--font-script)] text-3xl text-[#F9E3A6] sm:text-4xl">
            For {currentGreeting.to} · With love from {currentGreeting.from}
          </p>
          <h2 className="prism-gold-text mt-1 font-[family-name:var(--font-regal)] text-3xl font-semibold tracking-[0.02em] sm:text-4xl">
            Happy New Year 2027
          </h2>
          <p className="mt-1.5 text-xs text-[#D6CEB9] sm:text-sm">
            Tap anywhere in the midnight sky to launch huge custom prism fireworks
          </p>

          <div
            className="mt-5 flex flex-wrap items-center justify-center gap-2.5"
            role="group"
            aria-label="Celebration effect boosts"
          >
            <button
              type="button"
              aria-pressed={prismOn}
              onClick={onPrismStardust}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[#E8BE5A]/55 bg-[#121D3D] px-4 py-2 text-xs font-medium text-[#FFF0C4] transition-colors hover:bg-[#1C2D5C]"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#F5CF7A]" />
              <span>Prism Stardust</span>
            </button>
            <button
              type="button"
              onClick={onMegaSkyShots}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-gradient-to-b from-[#FFF0C4] via-[#E8BE5A] to-[#B88625] px-5 py-2 text-xs font-semibold text-[#090E1D] shadow-[0_6px_22px_rgba(232,190,90,0.28)] transition-transform hover:scale-[1.02] active:scale-95"
            >
              <span>Mega Sky-Shots</span>
            </button>
            <button
              type="button"
              aria-pressed={petalsOn}
              onClick={() => {
                celebrationAudio.playLuxuryClick();
                onTogglePetals();
              }}
              className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-medium transition-colors ${
                petalsOn
                  ? 'border-[#FFF3CC] bg-[#1A2852] text-[#FFF3CC]'
                  : 'border-[#F5DCA0]/30 bg-[#0A1124] text-[#D6CEB9] hover:border-[#F5DCA0]/60'
              }`}
            >
              <span>Golden Petals &amp; Confetti</span>
            </button>
          </div>
        </div>

        <div className="gold-hairline my-8 h-px w-full" />

        {/* === Part B: 3 Wishes for 2027 === */}
        <div>
          <div className="text-center">
            <h3 className="prism-gold-text font-[family-name:var(--font-display)] text-xl font-semibold tracking-wider sm:text-2xl">
              3 Wishes for 2027
            </h3>
            <p className="mt-1 text-xs text-[#D6CEB9] sm:text-sm">
              Inscribe up to three wishes and launch them as rising golden stars
            </p>
          </div>

          <form onSubmit={handleSealWishes} className="mt-5 space-y-3" noValidate>
            <input
              type="text"
              aria-label="First wish for 2027"
              value={wish1}
              onChange={(e) => setWish1(e.target.value)}
              maxLength={110}
              placeholder="Wish I — Health, peace, and quiet strength..."
              className="w-full rounded-xl border border-[#E8BE5A]/38 bg-[#070C1D]/90 px-4 py-3 text-sm text-[#FFF2CE] placeholder-[#D6CEB9]/40 transition-colors focus:border-[#FFF0C4] focus:outline-none"
            />
            <input
              type="text"
              aria-label="Second wish for 2027"
              value={wish2}
              onChange={(e) => setWish2(e.target.value)}
              maxLength={110}
              placeholder="Wish II — Joyful moments with the people I love..."
              className="w-full rounded-xl border border-[#E8BE5A]/38 bg-[#070C1D]/90 px-4 py-3 text-sm text-[#FFF2CE] placeholder-[#D6CEB9]/40 transition-colors focus:border-[#FFF0C4] focus:outline-none"
            />
            <input
              type="text"
              aria-label="Third wish for 2027"
              value={wish3}
              onChange={(e) => setWish3(e.target.value)}
              maxLength={110}
              placeholder="Wish III — Courage for one bold new chapter..."
              className="w-full rounded-xl border border-[#E8BE5A]/38 bg-[#070C1D]/90 px-4 py-3 text-sm text-[#FFF2CE] placeholder-[#D6CEB9]/40 transition-colors focus:border-[#FFF0C4] focus:outline-none"
            />

            {wishError && (
              <p role="alert" className="text-center text-xs text-[#FFB799]">
                {wishError}
              </p>
            )}

            <div className="flex justify-center pt-1.5">
              <button
                type="submit"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-gradient-to-b from-[#FFF0C4] via-[#E8BE5A] to-[#B88625] px-7 py-2 text-sm font-semibold text-[#090E1D] shadow-[0_8px_24px_rgba(232,190,90,0.3)] transition-transform hover:scale-[1.02] active:scale-95"
              >
                <Star className="h-4 w-4" />
                <span>Seal Wishes</span>
              </button>
            </div>
          </form>

          {sealedWishes && (
            <div
              role="status"
              aria-live="polite"
              data-testid="sealed-wishes-banner"
              className="card-reveal dark-foil-card mt-4 rounded-2xl px-5 py-4 text-center"
            >
              <p className="text-xs font-medium tracking-[0.16em] text-[#E8BE5A]">
                {sealedWishes.length} {sealedWishes.length === 1 ? 'wish' : 'wishes'} launched into the 2027 sky
              </p>
              <ul className="mt-2 space-y-1 font-[family-name:var(--font-editorial)] text-base italic text-[#FFF0C4]">
                {sealedWishes.map((w, idx) => (
                  <li key={`${w}-${idx}`}>✦ “{w}”</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="gold-hairline my-8 h-px w-full" />

        {/* === Part C: Send One of Your Own (Personalization & Share Link) === */}
        <footer id="send-your-own" aria-label="Send One of Your Own">
          <div className="text-center">
            <h3 className="prism-gold-text font-[family-name:var(--font-display)] text-xl font-semibold tracking-wider sm:text-2xl">
              Send One of Your Own
            </h3>
            <p className="mt-1 text-xs text-[#D6CEB9] sm:text-sm">
              First names only · No phone numbers, addresses, or photos
            </p>
          </div>

          <form onSubmit={handleSubmitCard} className="mt-5 space-y-4" noValidate>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="send-to" className="mb-1.5 block text-xs tracking-wide text-[#F5DCA0]">
                  To (First Name)
                </label>
                <input
                  id="send-to"
                  type="text"
                  value={toName}
                  onChange={(e) => setToName(e.target.value)}
                  maxLength={24}
                  placeholder="Mama"
                  className="w-full rounded-xl border border-[#E8BE5A]/38 bg-[#070C1D]/90 px-4 py-3 text-sm text-[#FFF2CE] placeholder-[#D6CEB9]/40 transition-colors focus:border-[#FFF0C4] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="send-from" className="mb-1.5 block text-xs tracking-wide text-[#F5DCA0]">
                  From (First Name)
                </label>
                <input
                  id="send-from"
                  type="text"
                  value={fromName}
                  onChange={(e) => setFromName(e.target.value)}
                  maxLength={24}
                  placeholder="Mahesh"
                  className="w-full rounded-xl border border-[#E8BE5A]/38 bg-[#070C1D]/90 px-4 py-3 text-sm text-[#FFF2CE] placeholder-[#D6CEB9]/40 transition-colors focus:border-[#FFF0C4] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="send-message" className="mb-1.5 block text-xs tracking-wide text-[#F5DCA0]">
                Your Own Message
              </label>
              <textarea
                id="send-message"
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                maxLength={220}
                placeholder="Write your heartfelt 2027 message..."
                className="w-full resize-none rounded-xl border border-[#E8BE5A]/38 bg-[#070C1D]/90 px-4 py-3 text-sm text-[#FFF2CE] placeholder-[#D6CEB9]/40 transition-colors focus:border-[#FFF0C4] focus:outline-none"
              />
            </div>

            {cardError && (
              <p role="alert" className="text-center text-xs text-[#FFB799]">
                {cardError}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <button
                type="submit"
                className="min-h-[46px] rounded-full bg-gradient-to-b from-[#FFF0C4] via-[#E8BE5A] to-[#B88625] px-8 py-2.5 text-sm font-semibold tracking-wide text-[#090E1D] shadow-[0_10px_28px_rgba(232,190,90,0.3)] transition-transform hover:scale-[1.02] active:scale-95"
              >
                Update the Card
              </button>

              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-full border border-[#F5DCA0]/55 bg-[#121D3D] px-6 py-2.5 text-sm font-medium text-[#FAF6EE] transition-colors hover:border-[#FFF2C9] hover:bg-[#1C2D5C]"
              >
                {copied ? <Check className="h-4 w-4 text-[#F5CF7A]" /> : <Copy className="h-4 w-4" />}
                <span>{copied ? 'Link Copied' : 'Copy Link'}</span>
              </button>
            </div>
          </form>
        </footer>
      </div>

      <p className="mt-6 text-center text-xs tracking-wide text-[#D6CEB9]/55">
        Lumière 2027 · A universal royal celebration crafted for the new year
      </p>
    </section>
  );
}
