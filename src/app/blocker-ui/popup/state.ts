import { useEffect, useState } from 'react';
import {
  BREAK_MS,
  DURATION_PRESETS,
  isBreakActive,
  isPauseActive,
  isSessionActive,
  isStrictActive,
  isValidDomain,
  normalizeDomain,
  strictUntil,
  type CompletedSession,
  type Session,
  type StrictMode,
} from '../lib/blocklist';

export type BlockerStore = {
  // False until storage has loaded; the popup renders nothing before that so
  // the empty state never flashes on open.
  ready: boolean;
  blocklist: string[];
  pausedUntil: number | null;
  isPaused: boolean;
  session: Session | null;
  strict: StrictMode | null;
  justCompleted: CompletedSession | null;
  intent: string | null;
  lastDuration: number;
  // Blocked visits per domain today, from dailyCounts.
  visitsToday: Record<string, number>;
  // Minutes focused today (focusToday), for the Done recap.
  focusedTodayMinutes: number;
  breakUntil: number | null;
  breakActive: boolean;
  sessionActive: boolean;
  strictActive: boolean;
  addSite: (input: string) => Promise<string | null>;
  addDomainDirect: (domain: string) => Promise<void>;
  removeSite: (domain: string) => Promise<void>;
  restoreSite: (domain: string, index: number) => Promise<void>;
  pauseFor: (ms: number) => Promise<void>;
  resume: () => Promise<void>;
  startStrict: (ms: number | null) => Promise<void>;
  startSession: (minutes: number) => Promise<void>;
  stopSession: () => Promise<void>;
  dismissDone: () => Promise<void>;
  startBreak: () => Promise<void>;
  setLastDuration: (minutes: number) => Promise<void>;
};

export type StoreSeed = {
  blocklist: string[];
  pausedUntil?: number | null;
  session: Session | null;
  strict: StrictMode | null;
  justCompleted: CompletedSession | null;
  intent?: string | null;
  lastDuration?: number;
  visitsToday?: Record<string, number>;
  sessionVisits?: Record<string, number>;
  focusedTodayMinutes?: number;
  breakUntil?: number | null;
};

// In-memory stand-in for the extension's chrome.storage-backed store.
// Same shape and action rules; seeded per scene instead of read from storage.
// Timers below stand in for the background worker's alarms.
export function useBlockerStore(seed: StoreSeed): BlockerStore {
  const [blocklist, setBlocklist] = useState<string[]>(seed.blocklist);
  const [pausedUntil, setPausedUntil] = useState<number | null>(
    seed.pausedUntil ?? null,
  );
  const [session, setSession] = useState<Session | null>(seed.session);
  const [strict, setStrict] = useState<StrictMode | null>(seed.strict);
  const [justCompleted, setJustCompleted] = useState<CompletedSession | null>(
    seed.justCompleted,
  );
  // What the user wrote on the block page ("What did you sit down to do?").
  const [intent, setIntent] = useState<string | null>(seed.intent ?? null);
  const [lastDuration, setLastDurationState] = useState<number>(
    seed.lastDuration ?? DURATION_PRESETS[0].minutes,
  );
  const [visitsToday] = useState<Record<string, number>>(
    seed.visitsToday ?? {},
  );
  const [sessionVisits, setSessionVisits] = useState<Record<string, number>>(
    seed.sessionVisits ?? {},
  );
  const [focusedTodayMinutes, setFocusedTodayMinutes] = useState<number>(
    seed.focusedTodayMinutes ?? 0,
  );
  const [breakUntil, setBreakUntil] = useState<number | null>(
    seed.breakUntil ?? null,
  );

  // Session-end alarm: the session becomes justCompleted, carrying the intent
  // and per-site blocked visits for the Done recap, and counts toward today.
  useEffect(() => {
    if (!session) return;
    const id = window.setTimeout(
      () => {
        setJustCompleted({ ...session, intent, blockedBySite: sessionVisits });
        setFocusedTodayMinutes((m) => m + session.durationMinutes);
        setSession(null);
        setIntent(null);
        setSessionVisits({});
      },
      Math.max(0, session.endsAt - Date.now()),
    );
    return () => window.clearTimeout(id);
  }, [session, intent, sessionVisits]);

  // Break end: nothing to undo (blocking stayed on); the countdown just ends.
  useEffect(() => {
    if (breakUntil === null) return;
    const id = window.setTimeout(
      () => setBreakUntil(null),
      Math.max(0, breakUntil - Date.now()),
    );
    return () => window.clearTimeout(id);
  }, [breakUntil]);

  // Pause-end alarm: blocking comes back on its own.
  useEffect(() => {
    if (pausedUntil === null) return;
    const id = window.setTimeout(
      () => setPausedUntil(null),
      Math.max(0, pausedUntil - Date.now()),
    );
    return () => window.clearTimeout(id);
  }, [pausedUntil]);

  const sessionActive = isSessionActive(session);
  const strictActive = isStrictActive(strict);
  const isPaused = isPauseActive(pausedUntil);
  const breakActive = isBreakActive(breakUntil);

  // New sites go to the top of the list, where they're visible.
  const addSite = async (input: string): Promise<string | null> => {
    const domain = normalizeDomain(input);
    if (!domain) return null;
    if (!isValidDomain(domain)) return 'Try a full domain, like youtube.com';
    if (blocklist.includes(domain)) return `${domain} is already blocked`;
    setBlocklist([domain, ...blocklist]);
    return null;
  };

  const addDomainDirect = async (domain: string) => {
    if (!domain || blocklist.includes(domain)) return;
    setBlocklist([domain, ...blocklist]);
  };

  const removeSite = async (domain: string) => {
    if (strictActive) return;
    setBlocklist(blocklist.filter((d) => d !== domain));
  };

  // Undo for removeSite: puts the domain back where it was.
  const restoreSite = async (domain: string, index: number) => {
    if (blocklist.includes(domain)) return;
    const next = [...blocklist];
    next.splice(Math.min(index, next.length), 0, domain);
    setBlocklist(next);
  };

  const pauseFor = async (ms: number) => {
    if (sessionActive || strictActive) return;
    setPausedUntil(Date.now() + ms);
  };

  const resume = async () => {
    setPausedUntil(null);
  };

  const startStrict = async (ms: number | null) => {
    if (blocklist.length === 0) return;
    setStrict({ startedAt: Date.now(), until: strictUntil(ms) });
    setPausedUntil(null);
  };

  // Starting a session ends any pause; the session blocks either way.
  const startSession = async (minutes: number) => {
    if (blocklist.length === 0) return;
    const now = Date.now();
    setSession({
      startedAt: now,
      durationMinutes: minutes,
      endsAt: now + minutes * 60 * 1000,
    });
    setJustCompleted(null);
    setPausedUntil(null);
    setBreakUntil(null);
    setSessionVisits({});
    setLastDurationState(minutes);
  };

  // A stopped session still counts toward today for the time it ran.
  const stopSession = async () => {
    if (session) {
      const ran = Math.floor((Date.now() - session.startedAt) / 60000);
      setFocusedTodayMinutes((m) => m + Math.max(0, ran));
    }
    setSession(null);
    setIntent(null);
    setSessionVisits({});
  };

  const dismissDone = async () => {
    setJustCompleted(null);
    setBreakUntil(null);
  };

  const startBreak = async () => {
    setBreakUntil(Date.now() + BREAK_MS);
  };

  const setLastDuration = async (minutes: number) => {
    setLastDurationState(minutes);
  };

  return {
    ready: true,
    blocklist,
    pausedUntil,
    isPaused,
    session,
    strict,
    justCompleted,
    intent,
    lastDuration,
    visitsToday,
    focusedTodayMinutes,
    breakUntil,
    breakActive,
    sessionActive,
    strictActive,
    addSite,
    addDomainDirect,
    removeSite,
    restoreSite,
    pauseFor,
    resume,
    startStrict,
    startSession,
    stopSession,
    dismissDone,
    startBreak,
    setLastDuration,
  };
}
