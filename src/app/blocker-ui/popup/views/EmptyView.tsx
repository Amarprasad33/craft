import { useEffect, useRef, useState } from 'react';
import { ClockIcon } from '../../lib/components';
import { OpenTabChip } from './OpenTabsChips';
import type { OpenTab } from '../types';

export function EmptyView(props: {
  openTabs: OpenTab[];
  onAddSite: (input: string) => Promise<string | null>;
  onAddDomain: (domain: string) => void;
}) {
  const [input, setInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Adding is the only thing to do here, so the field takes focus.
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = await props.onAddSite(input);
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    setInput('');
  };

  return (
    <div className="flex-1 flex flex-col px-4 py-5">
      <h2 className="text-[24px] leading-[30px] font-semibold tracking-[-0.02em]">
        Add the site that
        <br />
        steals your time.
      </h2>
      <p className="text-[13px] text-fg-2 mt-1.5 mb-4">
        Start with one. You can add more any time.
      </p>
      <form onSubmit={handleAdd} className="flex gap-2">
        <input
          ref={inputRef}
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
            if (error) setError(null);
          }}
          placeholder="youtube.com"
          aria-label="Site to block"
          className={`flex-1 min-w-0 h-[38px] bg-surface text-[13px] px-3 rounded-md border outline-none transition-colors ${
            error ? 'border-error' : 'border-field focus:border-accent'
          }`}
        />
        <button
          type="submit"
          className="h-[38px] px-4 rounded-md text-[13px] font-medium bg-accent text-on-accent hover:brightness-110 transition-all"
        >
          Add
        </button>
      </form>
      {error && <div className="mt-2 text-[11px] text-error">{error}</div>}

      {props.openTabs.length > 0 && (
        <div className="mt-5">
          <div className="text-[11px] uppercase tracking-[0.14em] text-fg-2 font-semibold mb-2">
            From open tabs
          </div>
          <div className="flex flex-wrap gap-1.5">
            {props.openTabs.slice(0, 8).map((t) => (
              <OpenTabChip
                key={t.host}
                openTab={t}
                onClick={() => props.onAddDomain(t.host)}
              />
            ))}
          </div>
        </div>
      )}

      {/* Pushes the note to the bottom of the fixed-height popup, min 24px gap. */}
      <div className="flex-1 min-h-6" />
      <div className="pt-3 border-t border-line text-[11px] text-fg-3 flex items-center gap-1.5">
        <ClockIcon size={12} />
        Focus sessions unlock after your first site.
      </div>
    </div>
  );
}
