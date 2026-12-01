import { useEffect, useRef, useState } from 'react';
import {
  DURATION_PRESETS,
  formatShortTime,
  type StrictMode,
} from '../../lib/blocklist';
import { CloseIcon, LockIcon, SiteFavicon } from '../../lib/components';
import { OpenTabsChips } from './OpenTabsChips';
import type { OpenTab } from '../types';

type Props = {
  blocklist: string[];
  isPaused: boolean;
  strictActive: boolean;
  strict: StrictMode | null;
  openTabs: OpenTab[];
  selectedDuration: number;
  onSelectDuration: (minutes: number) => void;
  onStartFocus: () => void;
  onResume: () => void;
  onAddSite: (input: string) => Promise<string | null>;
  onAddDomain: (domain: string) => void;
  onRemove: (domain: string) => void;
};

export function SitesView(props: Props) {
  const [input, setInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleAdd = async () => {
    const err = await props.onAddSite(input);
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    setInput('');
  };

  const projectedEnd = formatShortTime(
    Date.now() + props.selectedDuration * 60 * 1000,
  );

  return (
    <>
      {props.isPaused && !props.strictActive && (
        <PausedBanner onResume={props.onResume} />
      )}

      <FocusRow
        selected={props.selectedDuration}
        onSelect={props.onSelectDuration}
        onStart={props.onStartFocus}
        disabled={props.isPaused}
        projectedEnd={projectedEnd}
      />

      <AddSiteForm
        value={input}
        error={error}
        inputRef={inputRef}
        onChange={(v) => {
          setInput(v);
          if (error) setError(null);
        }}
        onSubmit={handleAdd}
      />

      {error && (
        <div className="px-4 py-2 text-[12px] text-[color:var(--color-error)] border-b border-line">
          {error}
        </div>
      )}

      <OpenTabsChips
        openTabs={props.openTabs}
        blocklist={props.blocklist}
        onAddDomain={props.onAddDomain}
      />

      <BlockedList
        domains={props.blocklist}
        strictActive={props.strictActive}
        openTabs={props.openTabs}
        onRemove={props.onRemove}
      />

      {props.strictActive && props.strict && (
        <div className="mt-auto px-4 py-3.5 border-t border-line text-[12px] leading-[17px] text-fg-2">
          Strict until {formatShortTime(props.strict.until)}. No pause, no
          edits. Adding sites still works.
        </div>
      )}
    </>
  );
}

function PausedBanner(props: { onResume: () => void }) {
  return (
    <div className="px-4 py-3 border-b border-line bg-[color:var(--color-paused)]/5 flex items-start gap-3">
      <div className="flex-1 text-[12px] leading-snug">
        <span className="text-[color:var(--color-paused)] font-medium">
          Sites are open.
        </span>{' '}
        <span className="text-fg-2">
          Blocking stays off until you resume.
        </span>
      </div>
      <button
        onClick={props.onResume}
        className="text-[12px] h-7 px-3 rounded-md bg-raised text-fg border-0 hover:brightness-110 transition-all shrink-0 font-medium"
      >
        Resume
      </button>
    </div>
  );
}

function FocusRow(props: {
  selected: number;
  onSelect: (minutes: number) => void;
  onStart: () => void;
  disabled: boolean;
  projectedEnd: string;
}) {
  return (
    <section className="px-4 py-4 border-b border-line">
      <div className="flex items-center justify-between mb-2.5">
        <span className="text-[10px] uppercase tracking-[0.18em] text-fg-2 font-semibold leading-4">
          Focus
        </span>
        <span className="text-[12px] text-fg-3">until {props.projectedEnd}</span>
      </div>
      <div className="flex items-center gap-1.5">
        {DURATION_PRESETS.map((preset) => {
          const active = props.selected === preset.minutes;
          return (
            <button
              key={preset.minutes}
              onClick={() => props.onSelect(preset.minutes)}
              className={`w-11 h-[38px] rounded-md font-mono text-[13px] transition-colors ${
                active
                  ? 'bg-raised border border-raised text-fg'
                  : 'bg-transparent border border-line text-fg-2 hover:text-fg hover:bg-surface'
              }`}
            >
              {preset.label}
            </button>
          );
        })}
        <button
          onClick={props.onStart}
          disabled={props.disabled}
          className={`flex-1 h-[38px] rounded-md text-[13px] font-medium transition-colors ${
            props.disabled
              ? 'bg-surface text-fg-disabled border border-line cursor-not-allowed'
              : 'bg-accent text-on-accent hover:brightness-110'
          }`}
        >
          Start focus
        </button>
      </div>
    </section>
  );
}

function AddSiteForm(props: {
  value: string;
  error: string | null;
  inputRef: React.RefObject<HTMLInputElement | null>;
  onChange: (v: string) => void;
  onSubmit: () => void;
}) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        props.onSubmit();
      }}
      className="flex gap-2 px-4 py-4 border-b border-line"
    >
      <input
        ref={props.inputRef}
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        placeholder="Add a site..."
        className={`flex-1 h-[38px] bg-surface text-[14px] px-3 rounded-md border outline-none transition-colors ${
          props.error
            ? 'border-[color:var(--color-error)]'
            : 'border-line focus:border-fg-3'
        }`}
      />
      <button
        type="submit"
        className="h-[38px] px-4 rounded-md text-[13px] font-medium bg-raised text-fg hover:brightness-110 transition-all"
      >
        Add
      </button>
    </form>
  );
}

function BlockedList(props: {
  domains: string[];
  strictActive: boolean;
  openTabs: OpenTab[];
  onRemove: (domain: string) => void;
}) {
  const tabIcons = new Map<string, string>();
  for (const t of props.openTabs) {
    if (t.favIconUrl) tabIcons.set(t.host, t.favIconUrl);
  }
  return (
    <section className="px-2 pt-4 pb-3">
      <div className="flex items-center justify-between mb-2 px-2">
        <span className="text-[10px] uppercase tracking-[0.18em] text-fg-2 font-semibold leading-4">
          Blocked
        </span>
        <span className="text-[11px] font-mono text-fg-3">
          {props.domains.length}
        </span>
      </div>
      <ul className="max-h-[260px] overflow-y-auto">
        {props.domains.map((domain) => (
          <BlockedRow
            key={domain}
            domain={domain}
            strictActive={props.strictActive}
            tabIconUrl={tabIcons.get(domain)}
            onRemove={() => props.onRemove(domain)}
          />
        ))}
      </ul>
    </section>
  );
}

function BlockedRow(props: {
  domain: string;
  strictActive: boolean;
  tabIconUrl?: string;
  onRemove: () => void;
}) {
  return (
    <li className="group flex items-center gap-2.5 h-[42px] pl-2.5 pr-2 rounded-md hover:bg-raised transition-colors">
      <SiteFavicon domain={props.domain} size={18} tabIconUrl={props.tabIconUrl} />
      <span className="text-[14px] text-fg truncate">{props.domain}</span>
      {props.strictActive ? (
        <span className="ml-auto text-fg-3 shrink-0" aria-label="Locked">
          <LockIcon size={13} />
        </span>
      ) : (
        <button
          onClick={props.onRemove}
          className="ml-auto inline-flex items-center justify-center w-6 h-6 rounded-xs text-fg-3 opacity-0 group-hover:opacity-100 hover:text-fg hover:bg-[color:var(--color-fg)]/5 transition-all shrink-0"
          aria-label={`Remove ${props.domain}`}
        >
          <CloseIcon size={14} />
        </button>
      )}
    </li>
  );
}
