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

export type StrictMode = {
  until: number;
  startedAt: number;
};

export const STORAGE_KEYS = {
  blocklist: 'blocklist',
  isPaused: 'isPaused',
  session: 'session',
  strictMode: 'strictMode',
  justCompleted: 'justCompleted',
  dailyCounts: 'dailyCounts',
  sessionIntent: 'sessionIntent',
} as const;

export type DailyCount = { date: string; count: number };
export type DailyCounts = Record<string, DailyCount>;

export type FullState = {
  blocklist: string[];
  isPaused: boolean;
  session: Session | null;
  strictMode: StrictMode | null;
  justCompleted: Session | null;
  dailyCounts: DailyCounts;
  sessionIntent: string | null;
};

export type BlocklistState = FullState;

export const ALARM_NAMES = {
  sessionEnd: 'focus-session-end',
  strictEnd: 'strict-mode-end',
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

export function formatTimeRemaining(ms: number): string {
  if (ms <= 0) return '0:00';
  const totalSeconds = Math.ceil(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

export function formatColonTime(ms: number): string {
  if (ms <= 0) return '00 : 00';
  const totalSeconds = Math.ceil(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes.toString().padStart(2, '0')} : ${seconds.toString().padStart(2, '0')}`;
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
  { label: 'Strict for 1 hour', ms: 60 * 60 * 1000 },
  { label: 'Strict for 4 hours', ms: 4 * 60 * 60 * 1000 },
  { label: 'Strict until midnight', ms: null as number | null },
] as const;
