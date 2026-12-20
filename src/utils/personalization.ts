export interface GreetingCardData {
  to: string;
  from: string;
  message: string;
}

export const DEFAULT_GREETING: GreetingCardData = {
  to: 'Family',
  from: 'Mahesh',
  message: 'May 2027 bless every corner of our home with serene health, quiet joy, and golden moments shared together.',
};

const MAX_NAME_LENGTH = 24;
const MAX_MESSAGE_LENGTH = 220;

/**
 * Enforces the first-name-only rule:
 * strips digits (prevents phone numbers/street numbers), punctuation except apostrophe/hyphen,
 * and returns only the first word token cleanly title-cased if all-lowercase.
 */
export function sanitizeFirstName(raw: string, fallback = ''): string {
  const cleaned = raw
    .replace(/[\d@#+().,/\\:;!?_]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return fallback;

  const firstToken =
    cleaned
      .split(' ')[0]
      ?.replace(/[^a-zA-Z\u0C80-\u0CFF'-]/g, '')
      .replace(/^['-]+|['-]+$/g, '') ?? '';
  if (!firstToken || !/[a-zA-Z\u0C80-\u0CFF]/.test(firstToken)) return fallback;

  const trimmed = firstToken.slice(0, MAX_NAME_LENGTH);
  // Preserve Kannada or user casing if mixed-case; capitalize pure lowercase Latin words
  if (/^[a-z]/.test(trimmed) && trimmed === trimmed.toLowerCase()) {
    return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
  }
  return trimmed;
}

/**
 * Strips long phone-like digit clusters and trims whitespace from custom greeting messages.
 */
export function sanitizeMessage(raw: string, fallback = ''): string {
  const strippedPhones = raw.replace(/\+?\d[\d\s\-().]{6,}\d/g, '').replace(/\s+/g, ' ').trim();
  if (!strippedPhones) return fallback;
  return strippedPhones.slice(0, MAX_MESSAGE_LENGTH);
}

/**
 * Reads personalized greeting fields from a URL search string, falling back safely to defaults.
 */
export function parseGreetingFromSearch(search: string): GreetingCardData {
  const params = new URLSearchParams(search);
  const rawTo = params.get('to') ?? '';
  const rawFrom = params.get('from') ?? '';
  const rawMsg = params.get('msg') ?? '';

  return {
    to: sanitizeFirstName(rawTo, DEFAULT_GREETING.to),
    from: sanitizeFirstName(rawFrom, DEFAULT_GREETING.from),
    message: sanitizeMessage(rawMsg, DEFAULT_GREETING.message),
  };
}

/**
 * Builds a clean shareable URL preserving the origin and pathname, with only safe first-name parameters.
 */
export function buildShareUrl(baseOrigin: string, pathname: string, data: GreetingCardData): string {
  const params = new URLSearchParams();
  params.set('to', sanitizeFirstName(data.to, DEFAULT_GREETING.to));
  params.set('from', sanitizeFirstName(data.from, DEFAULT_GREETING.from));
  params.set('msg', sanitizeMessage(data.message, DEFAULT_GREETING.message));
  const cleanPath = pathname.startsWith('/') ? pathname : `/${pathname}`;
  return `${baseOrigin.replace(/\/$/, '')}${cleanPath}?${params.toString()}`;
}

export function shouldAutoOpenFromSearch(search: string): boolean {
  const params = new URLSearchParams(search);
  return params.get('autostart') === '1';
}
