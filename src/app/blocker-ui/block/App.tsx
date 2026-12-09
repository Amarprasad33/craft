import { useEffect, useReducer, useRef, useState } from 'react';
import {
  isSessionActive,
  isStrictActive,
  formatShortTime,
  formatTimeRemaining,
  ordinalSuffix,
  type Session,
  type StrictMode,
} from '../lib/blocklist';
import { Brand, LockIcon } from '../lib/components';
import { DitherField } from './DitherField';

// Extension reads these from chrome.storage (local + session) and chrome.tabs;
// here the craft stage seeds them. `savedIntent` is already resolved: the
// extension drops it when it's from an earlier day and no session is running.
export type BlockSeed = {
  session: Session | null;
  strict: StrictMode | null;
  domain: string | null;
  tryCount: number;
  savedIntent: string | null;
};

const INTENT_MAX = 80;
// Visits 1 and 2 stay quiet; the count only shows once it's a pattern.
const SHOW_COUNT_FROM = 3;

// `dither` is craft-only: the dither field experiment (DitherField.tsx), off
// unless the stage turns it on. Not part of the port.
function App({ seed, dither = false }: { seed: BlockSeed; dither?: boolean }) {
  const [session] = useState<Session | null>(seed.session);
  const [strict] = useState<StrictMode | null>(seed.strict);
  const [domain] = useState<string | null>(seed.domain);
  const [tryCount] = useState<number>(seed.tryCount);
  const [intent, setIntent] = useState<string>('');
  const [savedIntent, setSavedIntent] = useState<string | null>(
    seed.savedIntent,
  );
  const [editing, setEditing] = useState(false);
  // Keystrokes in the intent field; each one sends a ripple through the field.
  const [pulse, setPulse] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  // Only animate state swaps, not the first render (the page already fades up).
  const [swapped, setSwapped] = useState(false);
  const [, forceTick] = useReducer((x: number) => x + 1, 0);

  const sessionActive = isSessionActive(session);
  const strictActive = isStrictActive(strict);

  useEffect(() => {
    if (!sessionActive) return;
    const id = window.setInterval(() => forceTick(), 1000);
    return () => window.clearInterval(id);
  }, [sessionActive]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const value = intent.trim();
    if (!value) return;
    // Extension: set STORAGE_KEYS.sessionIntent to { text: value, date: todayKey() }.
    setSavedIntent(value);
    setIntent('');
    setEditing(false);
    setSwapped(true);
  };

  const startEdit = () => {
    setIntent(savedIntent ?? '');
    setEditing(true);
    setSwapped(true);
  };

  const cancelEdit = () => {
    setIntent('');
    setEditing(false);
    setSwapped(true);
  };

  const clear = () => {
    // Extension: remove STORAGE_KEYS.sessionIntent.
    setSavedIntent(null);
    setIntent('');
    setEditing(false);
    setSwapped(true);
  };

  const showForm = !savedIntent || editing;
  const swapAnim = swapped
    ? 'animate-[fade-up_300ms_var(--ease-out-custom)] motion-reduce:animate-none'
    : '';

  const eyebrow = [
    'Blocked',
    domain,
    domain && tryCount >= SHOW_COUNT_FROM
      ? `${ordinalSuffix(tryCount)} visit today`
      : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <main className="min-h-screen bg-ground text-fg font-sans relative overflow-hidden animate-[fade-in_250ms_var(--ease-out-custom)] motion-reduce:animate-none">
      {dither && (
        <DitherField
          tone={sessionActive ? 'session' : strictActive ? 'strict' : 'idle'}
          calm={!!savedIntent && !editing}
          pulse={pulse}
          originRef={inputRef}
        />
      )}
      <header className="absolute top-0 left-0 right-0 flex items-center justify-between px-8 py-6">
        <Brand size={22} />
        <StatusPill
          session={sessionActive ? session : null}
          strict={strictActive ? strict : null}
        />
      </header>

      <div className="relative min-h-screen flex items-center justify-center px-8">
        <div className="w-full max-w-[560px] animate-[fade-up_400ms_var(--ease-out-custom)] motion-reduce:animate-none">
          <div className="text-[12px] uppercase tracking-[0.18em] text-fg-3 font-semibold mb-5">
            {eyebrow}
          </div>

          {showForm ? (
            <div key="ask" className={swapAnim}>
              <h1 className="text-[64px] leading-[68px] font-semibold tracking-[-0.04em] mb-10">
                What did you
                <br />
                sit down to do?
              </h1>
              <form onSubmit={handleSubmit}>
                <div className="flex gap-2">
                  <input
                    ref={inputRef}
                    autoFocus
                    value={intent}
                    maxLength={INTENT_MAX}
                    onChange={(e) => {
                      setIntent(e.target.value);
                      setPulse((n) => n + 1);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape' && editing) cancelEdit();
                    }}
                    placeholder="Type it out..."
                    aria-label="What did you sit down to do?"
                    // No border: a hairline ring + soft shadow (--shadow-input*), per theme.
                    className="flex-1 min-w-0 h-[52px] bg-input text-[18px] px-4 rounded-lg outline-none transition-shadow shadow-(--shadow-input) focus:shadow-(--shadow-input-focus)"
                  />
                  <button
                    type="submit"
                    disabled={!intent.trim()}
                    className={`h-[52px] px-5 rounded-lg text-[14px] font-medium transition-all ${
                      intent.trim()
                        ? 'bg-accent text-on-accent hover:brightness-110'
                        : 'bg-input text-fg-disabled shadow-(--shadow-input) cursor-not-allowed'
                    }`}
                  >
                    Save
                  </button>
                </div>
                <div className="text-[12px] text-fg-3 mt-3">
                  {editing
                    ? 'Enter saves. Esc cancels.'
                    : sessionActive
                      ? "We'll keep it here until your session ends."
                      : "We'll keep it here for the rest of today."}
                </div>
              </form>
            </div>
          ) : (
            <div key="saved" className={swapAnim}>
              <div className="text-[18px] text-fg-2 mb-2">You sat down to</div>
              <p className="text-[40px] leading-[46px] font-semibold tracking-[-0.03em] text-balance break-words mb-10">
                {savedIntent}
              </p>
              <div className="flex items-center gap-5">
                <button
                  // Extension: chrome.tabs.getCurrent() → chrome.tabs.remove(tab.id).
                  onClick={() => {}}
                  className="h-[46px] px-5 rounded-md text-[14px] font-medium bg-accent text-on-accent hover:brightness-110 transition-all"
                >
                  Close tab
                </button>
                <button
                  onClick={startEdit}
                  className="text-[14px] text-fg-2 hover:text-fg transition-colors"
                >
                  Edit
                </button>
                <button
                  onClick={clear}
                  className="text-[14px] text-fg-2 hover:text-fg transition-colors"
                >
                  Clear
                </button>
              </div>
              <div className="text-[12px] text-fg-3 mt-4">
                {sessionActive
                  ? 'Kept until your session ends.'
                  : 'Kept for the rest of today.'}
              </div>
            </div>
          )}
        </div>
      </div>

      <footer className="absolute bottom-0 left-0 right-0 flex items-end justify-between px-8 py-6 text-[12px]">
        <span className="text-fg-2">
          {sessionActive
            ? `No pausing until your session ends at ${formatShortTime(session.endsAt)}.`
            : strictActive
              ? `No pausing or removing sites until ${formatShortTime(strict.until)}.`
              : 'Blocking stays on until you pause it.'}
        </span>
        <button
          // Extension: chrome.action.openPopup(); if that's missing or rejects,
          // fall back to chrome.tabs.create({ url: chrome.runtime.getURL('/popup.html') }).
          onClick={() => {}}
          className="text-fg-3 hover:text-fg transition-colors"
        >
          Edit blocklist
        </button>
      </footer>
    </main>
  );
}

// Same looks as the popup header's StatusPill (Blocking / In session /
// Strict), display-only: no chevron, since nothing opens. In session adds the
// live time left.
function StatusPill(props: {
  session: Session | null;
  strict: StrictMode | null;
}) {
  if (props.session) {
    return (
      <span className="inline-flex items-center gap-1.5 h-6 px-2.5 rounded-pill text-[11px] font-medium whitespace-nowrap tabular-nums bg-accent-tint text-accent">
        <LockIcon size={11} />
        In session · {formatTimeRemaining(props.session.endsAt - Date.now())}
      </span>
    );
  }
  if (props.strict) {
    return (
      <span className="inline-flex items-center gap-1.5 h-6 px-2.5 rounded-pill text-[11px] font-medium whitespace-nowrap bg-fg text-ground">
        <LockIcon size={11} />
        Strict until {formatShortTime(props.strict.until)}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 h-6 px-2.5 rounded-pill text-[11px] font-medium whitespace-nowrap border border-line text-fg">
      <span className="inline-block h-[5px] w-[5px] rounded-pill bg-accent" />
      Blocking
    </span>
  );
}

export default App;
