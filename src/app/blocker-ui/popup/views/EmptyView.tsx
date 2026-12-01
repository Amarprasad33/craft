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
    <div className="px-4 py-5">
      <h2 className="text-[20px] leading-[26px] font-semibold tracking-[-0.02em]">
        Add the site that
        <br />
        steals your time.
      </h2>
      <p className="text-[12px] text-fg-2 mt-1.5 mb-4">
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
          className={`flex-1 h-[38px] bg-surface text-[14px] px-3 rounded-md border outline-none ${
            error
              ? 'border-[color:var(--color-error)]'
              : 'border-[color:var(--color-accent)]/60 focus:border-accent'
          }`}
        />
        <button
          type="submit"
          className="h-[38px] px-4 rounded-md text-[13px] font-medium bg-accent text-on-accent hover:brightness-110 transition-all"
        >
          Add
        </button>
      </form>
      {error && (
        <div className="mt-2 text-[12px] text-[color:var(--color-error)]">
          {error}
        </div>
      )}

      {props.openTabs.length > 0 && (
        <div className="mt-5">
          <div className="text-[10px] uppercase tracking-[0.18em] text-fg-2 font-semibold mb-2">
            From your open tabs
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

      <div className="mt-6 pt-3 border-t border-line text-[11px] text-fg-3 flex items-center gap-1.5">
        <ClockIcon size={12} />
        Focus sessions unlock after your first site.
      </div>
    </div>
  );
}
