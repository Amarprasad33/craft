import { useEffect, useState } from 'react';
import {
  isSessionActive,
  isStrictActive,
  isValidDomain,
  midnightEpoch,
  normalizeDomain,
  type Session,
  type StrictMode,
} from '../lib/blocklist';

export type BlockerStore = {
  blocklist: string[];
  isPaused: boolean;
  session: Session | null;
  strict: StrictMode | null;
  justCompleted: Session | null;
  intent: string | null;
  sessionActive: boolean;
  strictActive: boolean;
  addSite: (input: string) => Promise<string | null>;
  addDomainDirect: (domain: string) => Promise<void>;
  removeSite: (domain: string) => Promise<void>;
  setPaused: (next: boolean) => Promise<void>;
  startStrict: (ms: number | null) => Promise<void>;
  startSession: (minutes: number) => Promise<void>;
  stopSession: () => Promise<void>;
  dismissDone: () => Promise<void>;
};

export type StoreSeed = {
  blocklist: string[];
  isPaused: boolean;
  session: Session | null;
  strict: StrictMode | null;
  justCompleted: Session | null;
  intent?: string | null;
};

// In-memory stand-in for the extension's chrome.storage-backed store.
// Same shape and action rules; seeded per scene instead of read from storage.
export function useBlockerStore(seed: StoreSeed): BlockerStore {
  const [blocklist, setBlocklist] = useState<string[]>(seed.blocklist);
  const [isPaused, setIsPaused] = useState(seed.isPaused);
  const [session, setSession] = useState<Session | null>(seed.session);
  const [strict, setStrict] = useState<StrictMode | null>(seed.strict);
  const [justCompleted, setJustCompleted] = useState<Session | null>(
    seed.justCompleted,
  );
  // What the user wrote on the block page ("What did you sit down to do?").
  const [intent, setIntent] = useState<string | null>(seed.intent ?? null);

  // The background worker moves an ended session into justCompleted.
  useEffect(() => {
    if (!session) return;
    const id = window.setTimeout(
      () => {
        setJustCompleted(session);
        setSession(null);
        setIntent(null);
      },
      Math.max(0, session.endsAt - Date.now()),
    );
    return () => window.clearTimeout(id);
  }, [session]);

  const sessionActive = isSessionActive(session);
  const strictActive = isStrictActive(strict);

  const addSite = async (input: string): Promise<string | null> => {
    const domain = normalizeDomain(input);
    if (!domain) return null;
    if (!isValidDomain(domain)) return 'Try a full domain, like youtube.com';
    if (blocklist.includes(domain)) return `${domain} is already blocked`;
    setBlocklist([...blocklist, domain]);
    return null;
  };

  const addDomainDirect = async (domain: string) => {
    if (!domain || blocklist.includes(domain)) return;
    setBlocklist([...blocklist, domain]);
  };

  const removeSite = async (domain: string) => {
    if (strictActive) return;
    setBlocklist(blocklist.filter((d) => d !== domain));
  };

  const setPaused = async (next: boolean) => {
    if (sessionActive || strictActive) return;
    setIsPaused(next);
  };

  const startStrict = async (ms: number | null) => {
    const until = ms === null ? midnightEpoch() : Date.now() + ms;
    setStrict({ startedAt: Date.now(), until });
    setIsPaused(false);
  };

  const startSession = async (minutes: number) => {
    if (blocklist.length === 0) return;
    const now = Date.now();
    setSession({
      startedAt: now,
      durationMinutes: minutes,
      endsAt: now + minutes * 60 * 1000,
    });
    setJustCompleted(null);
  };

  // Extension: also remove STORAGE_KEYS.sessionIntent here (a stopped
  // session ends the intent, same as the alarm does).
  const stopSession = async () => {
    setSession(null);
    setIntent(null);
  };

  const dismissDone = async () => {
    setJustCompleted(null);
  };

  return {
    blocklist,
    isPaused,
    session,
    strict,
    justCompleted,
    intent,
    sessionActive,
    strictActive,
    addSite,
    addDomainDirect,
    removeSite,
    setPaused,
    startStrict,
    startSession,
    stopSession,
    dismissDone,
  };
}
