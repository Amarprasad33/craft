export function normalizeDomain(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .replace(/\/.*$/, '')
    .replace(/\/$/, '');
}

export function isValidDomain(domain: string): boolean {
  return /^[a-z0-9.-]+\.[a-z]{2,}$/.test(domain);
}

export type Session = {
  endsAt: number;
  durationMinutes: number;
  startedAt: number;
};

// What the Done screen recaps. The background copies the intent and the
// session's blocked visits per domain in when the session ends.
export type CompletedSession = Session & {
  intent?: string | null;
  blockedBySite?: Record<string, number>;
};

// Minutes focused on one day: completed sessions in full, stopped ones for
// the time they ran.
export type FocusDay = { date: string; minutes: number };

export type StrictMode = {
  until: number;
  startedAt: number;
};

export const STORAGE_KEYS = {
  blocklist: 'blocklist',
  // Epoch ms when a timed pause ends. Replaces the old open-ended `isPaused`.
  pausedUntil: 'pausedUntil',
  // Last focus duration picked in the popup, in minutes.
  lastDuration: 'lastDuration',
  // Blocked visits per domain during the running session; reset when a
  // session starts.
  sessionVisits: 'sessionVisits',
  // FocusDay for today, shown on the Done screen.
  focusToday: 'focusToday',
  // Epoch ms when a break (from the Done screen) ends. Blocking stays on.
  breakUntil: 'breakUntil',
  session: 'session',
  strictMode: 'strictMode',
  justCompleted: 'justCompleted',
  dailyCounts: 'dailyCounts',
  sessionIntent: 'sessionIntent',
} as const;

// Answer to the block page's "What did you sit down to do?". Lives until the
// running session ends, or until the end of the day it was written.
export type Intent = { text: string; date: string };

export type DailyCount = { date: string; count: number };
export type DailyCounts = Record<string, DailyCount>;

export type FullState = {
  blocklist: string[];
  pausedUntil: number | null;
  lastDuration: number | null;
  sessionVisits: Record<string, number>;
  focusToday: FocusDay | null;
  breakUntil: number | null;
  session: Session | null;
  strictMode: StrictMode | null;
  justCompleted: CompletedSession | null;
  dailyCounts: DailyCounts;
  sessionIntent: Intent | null;
};

export type BlocklistState = FullState;

export const ALARM_NAMES = {
  sessionEnd: 'focus-session-end',
  strictEnd: 'strict-mode-end',
  // Fires at pausedUntil so blocking comes back on its own.
  pauseEnd: 'pause-end',
  // Every minute while a session, strict or pause is running, to refresh the
  // toolbar badge's countdown.
  badgeTick: 'badge-tick',
} as const;

export function isSessionActive(
  session: Session | null | undefined,
): session is Session {
  return !!session && session.endsAt > Date.now();
}

export function isStrictActive(
  strict: StrictMode | null | undefined,
): strict is StrictMode {
  return !!strict && strict.until > Date.now();
}

export function isPauseActive(
  pausedUntil: number | null | undefined,
): pausedUntil is number {
  return typeof pausedUntil === 'number' && pausedUntil > Date.now();
}

// The Done screen only shows for a while after the session ends, so it never
// greets you the next morning or hides the blocklist for hours.
export const DONE_TTL_MS = 10 * 60 * 1000;

export const BREAK_MS = 5 * 60 * 1000;

export function isBreakActive(
  breakUntil: number | null | undefined,
): breakUntil is number {
  return typeof breakUntil === 'number' && breakUntil > Date.now();
}

export function focusedTodayMinutes(day: FocusDay | null | undefined): number {
  return day && day.date === todayKey() ? day.minutes : 0;
}

export function isDoneFresh(
  completed: CompletedSession | null | undefined,
): completed is CompletedSession {
  return !!completed && Date.now() - completed.endsAt < DONE_TTL_MS;
}

// The intent to show right now, or null if it has expired. Accepts the old
// plain-string format (pre-Intent) and treats it as session-only.
export function activeIntentText(
  intent: Intent | string | null | undefined,
  sessionActive: boolean,
): string | null {
  if (!intent) return null;
  if (typeof intent === 'string') return sessionActive ? intent : null;
  return sessionActive || intent.date === todayKey() ? intent.text : null;
}

export function formatTimeRemaining(ms: number): string {
  if (ms <= 0) return '0:00';
  const totalSeconds = Math.ceil(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

export function formatColonTime(ms: number): string {
  if (ms <= 0) return '00:00';
  const totalSeconds = Math.ceil(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}

// "45m", "4h", "23h 30m": how long a lock will last, for menus and confirms.
export function formatDurationShort(ms: number): string {
  const totalMinutes = Math.max(1, Math.round(ms / 60000));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes}m`;
  return minutes === 0 ? `${hours}h` : `${hours}h ${minutes}m`;
}

export function formatEndTime(endsAt: number): string {
  const date = new Date(endsAt);
  return date
    .toLocaleTimeString(undefined, {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    })
    .toLowerCase()
    .replace(/\s/g, '');
}

export function formatShortTime(endsAt: number): string {
  const date = new Date(endsAt);
  const hours = date.getHours();
  const period = hours >= 12 ? 'pm' : 'am';
  const displayHour = hours % 12 || 12;
  const mins = date.getMinutes();
  return mins === 0
    ? `${displayHour}${period}`
    : `${displayHour}:${mins.toString().padStart(2, '0')}${period}`;
}

export function todayKey(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = (d.getMonth() + 1).toString().padStart(2, '0');
  const day = d.getDate().toString().padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function ordinalSuffix(n: number): string {
  const v = n % 100;
  if (v >= 11 && v <= 13) return `${n}th`;
  const last = n % 10;
  if (last === 1) return `${n}st`;
  if (last === 2) return `${n}nd`;
  if (last === 3) return `${n}rd`;
  return `${n}th`;
}

export function matchBlocklistDomain(
  hostname: string,
  blocklist: string[],
): string | null {
  const host = hostname.toLowerCase().replace(/^www\./, '');
  for (const domain of blocklist) {
    if (host === domain || host.endsWith('.' + domain)) {
      return domain;
    }
  }
  return null;
}

export const DURATION_PRESETS = [
  { label: '25', minutes: 25 },
  { label: '50', minutes: 50 },
  { label: '90', minutes: 90 },
] as const;

export function midnightEpoch(): number {
  const d = new Date();
  d.setHours(24, 0, 0, 0);
  return d.getTime();
}

export const STRICT_PRESETS = [
  { label: '1 hour', ms: 60 * 60 * 1000 },
  { label: '4 hours', ms: 4 * 60 * 60 * 1000 },
  { label: 'Until midnight', ms: null as number | null },
] as const;

// When a strict preset would end if started now. `null` = next midnight, which
// after 00:00 is almost a full day away; menus show this before committing.
export function strictUntil(ms: number | null): number {
  return ms === null ? midnightEpoch() : Date.now() + ms;
}

// Pause is always time-boxed; blocking comes back on its own.
export const PAUSE_PRESETS = [
  { label: '5 minutes', ms: 5 * 60 * 1000 },
  { label: '15 minutes', ms: 15 * 60 * 1000 },
  { label: '30 minutes', ms: 30 * 60 * 1000 },
] as const;
