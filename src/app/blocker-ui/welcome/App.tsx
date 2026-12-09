import { useState } from 'react';
import { normalizeDomain, isValidDomain } from '../lib/blocklist';
import {
  ArrowUpRightIcon,
  Brand,
  PinIcon,
  PuzzleIcon,
  SiteFavicon,
} from '../lib/components';
import type { OpenTab } from '../popup/types';

// Two steps on one page: block the first site, then pin the extension.
// Craft-only props: `openTabs` (extension: useOpenTabs()), `initialAdded`
// (seeds step 2) and `onTry` (stage jumps to the block page instead of
// following the link).
function App({
  openTabs,
  initialAdded = null,
  onTry,
}: {
  openTabs: OpenTab[];
  initialAdded?: string | null;
  onTry?: (domain: string) => void;
}) {
  const [input, setInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [added, setAdded] = useState<string | null>(initialAdded);
  // Only animate step swaps, not the first render (the page already fades up).
  const [swapped, setSwapped] = useState(false);

  const add = (domain: string) => {
    // Extension: append to STORAGE_KEYS.blocklist in chrome.storage.local.
    setAdded(domain);
    setSwapped(true);
    setError(null);
    setInput('');
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const domain = normalizeDomain(input);
    if (!domain) return;
    if (!isValidDomain(domain)) {
      setError('Try a full domain, like youtube.com');
      return;
    }
    add(domain);
  };

  const undo = () => {
    // Extension: remove `added` from the blocklist again.
    setAdded(null);
    setSwapped(true);
  };

  const stepAnim = swapped
    ? 'animate-[fade-up_300ms_var(--ease-out-custom)] motion-reduce:animate-none'
    : '';

  return (
    <main className="min-h-screen bg-ground text-fg font-sans relative overflow-hidden animate-[fade-in_250ms_var(--ease-out-custom)] motion-reduce:animate-none">
      <header className="absolute top-0 left-0 right-0 flex items-center justify-between px-8 py-6">
        <Brand size={22} />
        {added && (
          <div className="flex items-center gap-1.5 text-[12px] text-fg-2 animate-[fade-in_300ms_var(--ease-out-custom)] motion-reduce:animate-none">
            The puzzle icon is up here
            <ArrowUpRightIcon size={16} />
          </div>
        )}
      </header>

      <div className="min-h-screen flex items-center justify-center px-8">
        <div className="w-full max-w-[560px] animate-[fade-up_400ms_var(--ease-out-custom)] motion-reduce:animate-none">
          {added ? (
            <div key="step-2" className={stepAnim}>
              <StepLabel step={2} />
              <h1 className="text-[64px] leading-[68px] font-semibold tracking-[-0.04em] mb-4">
                Blocked.
              </h1>
              <div className="flex items-center gap-2.5 text-[18px] mb-1">
                <SiteFavicon domain={added} size={20} />
                <span className="text-fg">{added}</span>
                <button
                  onClick={undo}
                  className="text-[14px] text-fg-3 hover:text-fg transition-colors ml-1"
                >
                  Undo
                </button>
              </div>
              <p className="text-[14px] text-fg-2 mb-12">
                New visits open a quiet page instead. Tabs you already have
                open aren't touched.
              </p>

              <div className="text-[14px] text-fg font-medium mb-3">
                Now pin it, so focus sessions are one click away.
              </div>
              <ol className="rounded-lg border border-line bg-surface text-[14px] text-fg-2 mb-8">
                <li className="flex items-center gap-3 h-12 px-4">
                  <span className="font-mono text-[12px] text-fg-3 w-3">1</span>
                  <span className="flex items-center gap-1.5">
                    Click
                    <span className="text-fg">
                      <PuzzleIcon size={16} />
                    </span>
                    in Chrome's toolbar, top right.
                  </span>
                </li>
                <li className="flex items-center gap-3 h-12 px-4 border-t border-line">
                  <span className="font-mono text-[12px] text-fg-3 w-3">2</span>
                  <span className="flex items-center gap-1.5">
                    Click
                    <span className="text-fg">
                      <PinIcon size={16} />
                    </span>
                    next to Only Blocker.
                  </span>
                </li>
              </ol>

              <div className="flex gap-2">
                <a
                  href={`https://${added}`}
                  target="_blank"
                  rel="noreferrer"
                  onClick={(e) => {
                    if (!onTry) return;
                    e.preventDefault();
                    onTry(added);
                  }}
                  className="inline-flex items-center gap-1.5 h-[46px] px-5 rounded-md text-[14px] font-medium bg-accent text-on-accent hover:brightness-110 transition-all"
                >
                  Try it: open {added}
                  <ArrowUpRightIcon size={14} />
                </a>
                <button
                  // Extension: window.close().
                  onClick={() => {}}
                  className="h-[46px] px-5 rounded-md text-[14px] font-medium bg-raised text-fg hover:brightness-110 transition-all"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <div key="step-1" className={stepAnim}>
              <StepLabel step={1} />
              <h1 className="text-[64px] leading-[68px] font-semibold tracking-[-0.04em] mb-4">
                Block the sites that
                <br />
                steal your time.
              </h1>
              <p className="text-[18px] text-fg-2 mb-14">No shame, just space.</p>

              <form onSubmit={handleAdd}>
                <label
                  htmlFor="first-site"
                  className="block text-[14px] text-fg mb-3 font-medium"
                >
                  Start with the one that takes the most right now.
                </label>
                <SiteInput
                  id="first-site"
                  value={input}
                  error={error}
                  onChange={(v) => {
                    setInput(v);
                    if (error) setError(null);
                  }}
                />
                <div
                  className={`mt-3 text-[12px] ${error ? 'text-error' : 'text-fg-3'}`}
                >
                  {error ??
                    'Everything stays on this device. No account, no tracking.'}
                </div>
              </form>

              <OpenTabSuggestions openTabs={openTabs} onPick={add} />
            </div>
          )}
        </div>
      </div>
    </main>
  );
}

function StepLabel({ step }: { step: 1 | 2 }) {
  return (
    <div className="text-[12px] uppercase tracking-[0.18em] text-fg-3 font-semibold mb-5">
      Step {step} of 2
    </div>
  );
}

function SiteInput(props: {
  id: string;
  value: string;
  error: string | null;
  onChange: (v: string) => void;
}) {
  const empty = props.value.trim() === '';
  return (
    <div className="flex gap-2">
      <input
        id={props.id}
        autoFocus
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        placeholder="youtube.com"
        // No border: a hairline ring + soft shadow (--shadow-input*), per theme.
        className={`flex-1 min-w-0 h-[52px] bg-input text-[18px] px-4 rounded-lg outline-none transition-shadow ${
          props.error ? 'shadow-(--shadow-input-error)' : 'shadow-(--shadow-input) focus:shadow-(--shadow-input-focus)'
        }`}
      />
      <button
        type="submit"
        disabled={empty}
        className={`h-[52px] px-5 rounded-lg text-[14px] font-medium transition-all ${
          empty
            ? 'bg-input text-fg-disabled shadow-(--shadow-input) cursor-not-allowed'
            : 'bg-accent text-on-accent hover:brightness-110'
        }`}
      >
        Add
      </button>
    </div>
  );
}

function OpenTabSuggestions(props: {
  openTabs: OpenTab[];
  onPick: (domain: string) => void;
}) {
  if (props.openTabs.length === 0) return null;
  return (
    <div className="mt-10">
      <div className="text-[12px] text-fg-2 mb-3">Or pick one of your open tabs</div>
      <div className="flex flex-wrap gap-2">
        {props.openTabs.slice(0, 6).map((t) => (
          <button
            key={t.host}
            type="button"
            onClick={() => props.onPick(t.host)}
            className="inline-flex items-center gap-2 h-9 pl-2.5 pr-3 rounded-md bg-surface border border-line text-[14px] text-fg-2 hover:text-fg hover:bg-raised transition-colors"
          >
            <SiteFavicon domain={t.host} size={16} tabIconUrl={t.favIconUrl} />
            {t.host}
          </button>
        ))}
      </div>
    </div>
  );
}

export default App;
