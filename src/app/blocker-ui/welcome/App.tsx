import { useState } from 'react';
import { normalizeDomain, isValidDomain } from '../lib/blocklist';
import { Brand } from '../lib/components';

function App() {
  const [input, setInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const domain = normalizeDomain(input);
    if (!domain) return;
    if (!isValidDomain(domain)) {
      setError('Try a full domain, like youtube.com');
      return;
    }
    // Extension: writes the domain to chrome.storage, then window.close() after 800ms.
    setDone(true);
  };

  return (
    <main className="min-h-screen bg-ground text-fg font-sans relative overflow-hidden animate-[fade-in_250ms_ease-out]">
      <header className="absolute top-0 left-0 right-0 flex items-start justify-between px-8 py-6">
        <Brand size={24} />
        <div className="text-[12px] text-fg-2 max-w-[220px] text-right leading-snug">
          Pin it from the puzzle icon so it's one click away.
        </div>
      </header>

      <div className="min-h-screen flex items-center justify-center px-8">
        <div className="w-full max-w-[720px] animate-[fade-up_400ms_ease-out]">
          <div className="text-[11px] uppercase tracking-[0.18em] text-fg-3 font-semibold mb-5">
            Welcome
          </div>

          <h1 className="text-[64px] leading-[68px] font-semibold tracking-[-0.04em] mb-4">
            Block the sites that
            <br />
            steal your time.
          </h1>
          <p className="text-[18px] text-fg-2 mb-14">No shame, just space.</p>

          <form onSubmit={handleAdd} className="max-w-[560px]">
            <label className="block text-[13px] text-fg mb-2 font-medium">
              Start with the one that takes the most right now.
            </label>
            <div className="flex gap-2">
              <input
                autoFocus
                value={input}
                onChange={(e) => {
                  setInput(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="youtube.com"
                className={`flex-1 h-[46px] bg-surface text-[15px] px-4 rounded-md border outline-none transition-colors ${
                  error
                    ? 'border-error'
                    : 'border-line focus:border-accent'
                }`}
              />
              <button
                type="submit"
                disabled={done}
                className="h-[46px] px-5 rounded-md text-[14px] font-medium bg-accent text-on-accent hover:brightness-110 transition-all disabled:opacity-60"
              >
                {done ? 'Added' : 'Add'}
              </button>
            </div>
            {error && (
              <div className="mt-2 text-[12px] text-error">
                {error}
              </div>
            )}
          </form>
        </div>
      </div>

      <footer className="absolute bottom-0 left-0 right-0 flex items-end justify-between px-8 py-6 text-[12px] text-fg-3">
        <span>Everything stays on this device. No account, no tracking.</span>
        <span>Takes ten seconds.</span>
      </footer>
    </main>
  );
}

export default App;
