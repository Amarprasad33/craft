import { useEffect, useReducer, useState } from 'react';
import {
  isSessionActive,
  formatColonTime,
  ordinalSuffix,
  type Session,
} from '../lib/blocklist';
import { Brand } from '../lib/components';

// Extension reads these from chrome.storage (local + session) and chrome.tabs;
// here the craft stage seeds them.
export type BlockSeed = {
  session: Session | null;
  domain: string | null;
  tryCount: number;
  savedIntent: string | null;
};

function App({ seed }: { seed: BlockSeed }) {
  const [session] = useState<Session | null>(seed.session);
  const [domain] = useState<string | null>(seed.domain);
  const [tryCount] = useState<number>(seed.tryCount);
  const [intent, setIntent] = useState<string>('');
  const [savedIntent, setSavedIntent] = useState<string | null>(
    seed.savedIntent,
  );
  const [, forceTick] = useReducer((x: number) => x + 1, 0);

  const sessionActive = isSessionActive(session);

  useEffect(() => {
    if (!sessionActive) return;
    const id = window.setInterval(() => forceTick(), 1000);
    return () => window.clearInterval(id);
  }, [sessionActive]);

  const remaining = sessionActive ? session.endsAt - Date.now() : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const value = intent.trim();
    if (!value) return;
    setSavedIntent(value);
    setIntent('');
  };

  return (
    <main className="min-h-screen bg-ground text-fg font-sans relative overflow-hidden animate-[fade-in_250ms_ease-out]">
      <header className="absolute top-0 left-0 right-0 flex items-center justify-between px-8 py-6">
        <Brand size={22} />
        {sessionActive && (
          <span className="inline-flex items-center gap-1.5 h-6 px-2.5 rounded-pill text-[12px] font-medium whitespace-nowrap bg-[color:var(--color-accent)]/12 text-[color:var(--color-accent)]">
            <span className="inline-block h-[5px] w-[5px] rounded-pill bg-[color:var(--color-accent)]" />
            Focus ends in {formatColonTime(remaining)}
          </span>
        )}
      </header>

      <div className="min-h-screen flex items-center justify-center px-8">
        <div className="w-full max-w-[720px] animate-[fade-up_400ms_ease-out]">
          <div className="text-[11px] uppercase tracking-[0.18em] text-fg-3 font-semibold mb-5">
            Blocked{domain && ` · ${domain.toUpperCase()}`}
          </div>

          <h1 className="text-[64px] leading-[68px] font-semibold tracking-[-0.04em] mb-10">
            What did you come
            <br />
            here to do?
          </h1>

          <form onSubmit={handleSubmit} className="max-w-[560px]">
            {savedIntent ? (
              <button
                type="button"
                onClick={() => {
                  setIntent(savedIntent);
                  setSavedIntent(null);
                }}
                className="w-full text-left pb-2 border-b border-line text-[18px] text-fg hover:border-fg-3 transition-colors cursor-text"
                aria-label="Edit saved intent"
              >
                {savedIntent}
              </button>
            ) : (
              <input
                autoFocus
                value={intent}
                onChange={(e) => setIntent(e.target.value)}
                placeholder="Type it out..."
                className="w-full bg-transparent border-b border-line pb-2 text-[18px] outline-none focus:border-accent transition-colors"
              />
            )}
            <div className="text-[12px] text-fg-3 mt-3">
              {savedIntent
                ? sessionActive
                  ? 'Saved for this session. Click to edit.'
                  : 'Saved. Click to edit.'
                : sessionActive
                  ? "Press Enter. We'll hold onto it until the session ends."
                  : "Press Enter to save. We'll keep it until you clear it."}
            </div>
          </form>
        </div>
      </div>

      <footer className="absolute bottom-0 left-0 right-0 flex items-end justify-between px-8 py-6">
        {tryCount > 0 && domain ? (
          <div className="flex items-baseline gap-2">
            <span className="font-mono text-[28px] leading-none text-fg tabular-nums">
              {ordinalSuffix(tryCount)}
            </span>
            <span className="text-[13px] text-fg-2">
              time you've tried {domain} today.
            </span>
          </div>
        ) : (
          <div />
        )}
        <button
          // Extension: chrome.action.openPopup().
          onClick={() => {}}
          className="text-[12px] text-fg-3 hover:text-fg transition-colors"
        >
          Edit blocklist
        </button>
      </footer>
    </main>
  );
}

export default App;
