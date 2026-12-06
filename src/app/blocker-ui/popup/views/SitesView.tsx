import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  DURATION_PRESETS,
  formatShortTime,
  normalizeDomain,
  type StrictMode,
} from '../../lib/blocklist';
import { CloseIcon, LockIcon, SiteFavicon } from '../../lib/components';
import { OpenTabsChips } from './OpenTabsChips';
import type { OpenTab } from '../types';

const UNDO_MS = 5000;

type Props = {
  blocklist: string[];
  visitsToday: Record<string, number>;
  // Only passed while active.
  pausedUntil: number | null;
  strict: StrictMode | null;
  openTabs: OpenTab[];
  selectedDuration: number;
  onSelectDuration: (minutes: number) => void;
  onStartFocus: () => void;
  onResume: () => void;
  onAddSite: (input: string) => Promise<string | null>;
  onAddDomain: (domain: string) => void;
  onRemove: (domain: string) => void;
  onRestore: (domain: string, index: number) => void;
};

// Two zones: Focus (the action) on top, and the Blocked section (add field,
// open-tab chips, list) filling the rest. The list is the popup's only
// scroll area, so the popup never grows past Chrome's 600px cap.
export function SitesView(props: Props) {
  const [input, setInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [justAdded, setJustAdded] = useState<string | null>(null);
  const [removed, setRemoved] = useState<{ domain: string; index: number } | null>(null);
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (!removed) return;
    const id = window.setTimeout(() => setRemoved(null), UNDO_MS);
    return () => window.clearTimeout(id);
  }, [removed]);

  // New rows land at the top; bring them into view and flash them once.
  const showAdded = (domain: string) => {
    setJustAdded(domain);
    listRef.current?.scrollTo({ top: 0 });
  };

  const handleAdd = async () => {
    const domain = normalizeDomain(input);
    const err = await props.onAddSite(input);
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    setInput('');
    if (domain) showAdded(domain);
  };

  const projectedEnd = formatShortTime(
    Date.now() + props.selectedDuration * 60 * 1000,
  );

  return (
    <div className="relative flex-1 min-h-0 flex flex-col">
      {props.pausedUntil !== null && (
        <PausedBanner until={props.pausedUntil} onResume={props.onResume} />
      )}

      <FocusRow
        selected={props.selectedDuration}
        onSelect={props.onSelectDuration}
        onStart={props.onStartFocus}
        projectedEnd={projectedEnd}
      />

      <section className="flex-1 min-h-0 flex flex-col pt-4">
        <div className="flex items-center justify-between px-4 mb-2.5">
          <Eyebrow>Blocked</Eyebrow>
          <span className="text-[11px] font-mono text-fg-3">
            {props.blocklist.length}
          </span>
        </div>

        <AddSiteForm
          value={input}
          error={error}
          onChange={(v) => {
            setInput(v);
            if (error) setError(null);
          }}
          onSubmit={handleAdd}
        />
        {error && (
          <div className="px-4 mt-1.5 text-[11px] text-error">{error}</div>
        )}

        <OpenTabsChips
          openTabs={props.openTabs}
          blocklist={props.blocklist}
          onAddDomain={(d) => {
            props.onAddDomain(d);
            showAdded(d);
          }}
        />

        <BlockedList
          listRef={listRef}
          domains={props.blocklist}
          visitsToday={props.visitsToday}
          strictActive={props.strict !== null}
          openTabs={props.openTabs}
          justAdded={justAdded}
          onRemove={(domain) => {
            const index = props.blocklist.indexOf(domain);
            props.onRemove(domain);
            setRemoved({ domain, index });
          }}
        />
      </section>

      {props.strict && (
        <div className="shrink-0 px-4 py-3 border-t border-line text-[11px] leading-[16px] text-fg-2 flex items-center gap-2">
          <LockIcon size={12} />
          Locked in. No pausing or removing sites.
        </div>
      )}

      {removed && (
        <UndoToast
          domain={removed.domain}
          onUndo={() => {
            props.onRestore(removed.domain, removed.index);
            showAdded(removed.domain);
            setRemoved(null);
          }}
        />
      )}
    </div>
  );
}

function Eyebrow(props: { children: React.ReactNode }) {
  return (
    <span className="text-[11px] uppercase tracking-[0.14em] text-fg-2 font-semibold leading-4">
      {props.children}
    </span>
  );
}

function PausedBanner(props: { until: number; onResume: () => void }) {
  return (
    <div className="shrink-0 px-4 py-2.5 border-b border-line bg-paused-tint flex items-center gap-3">
      <div className="flex-1 text-[13px] leading-[18px]">
        <span className="text-paused font-medium">
          Sites are open
        </span>{' '}
        <span className="text-fg-2">until {formatShortTime(props.until)}.</span>
      </div>
      {/* Solid paused colour: a raised-grey button disappears into the tinted banner. */}
      <button
        onClick={props.onResume}
        className="text-[13px] h-7 px-3 rounded-md bg-paused text-on-paused border-0 hover:brightness-110 transition-all shrink-0 font-medium"
      >
        Resume now
      </button>
    </div>
  );
}

// Start focus stays available while paused: starting a session ends the pause.
function FocusRow(props: {
  selected: number;
  onSelect: (minutes: number) => void;
  onStart: () => void;
  projectedEnd: string;
}) {
  return (
    <section className="shrink-0 px-4 py-4 border-b border-line">
      <div className="flex items-center justify-between mb-2.5">
        <Eyebrow>Focus</Eyebrow>
        <span className="text-[11px] text-fg-3 tabular-nums">
          until {props.projectedEnd}
        </span>
      </div>
      <div className="flex items-center gap-1.5" role="group" aria-label="Focus length">
        {DURATION_PRESETS.map((preset) => {
          const active = props.selected === preset.minutes;
          return (
            <button
              key={preset.minutes}
              onClick={() => props.onSelect(preset.minutes)}
              aria-pressed={active}
              // Flex-centred with leading-none: as plain inline text the label
              // sat on the button's 16px/24px line and landed ~2px low.
              className={`inline-flex items-center justify-center h-[38px] px-2.5 rounded-md border leading-none transition-colors ${
                active
                  ? 'border-accent bg-accent-tint text-accent'
                  : 'border-line text-fg-2 hover:text-fg hover:bg-surface'
              }`}
            >
              <span className="inline-flex items-baseline gap-0.5">
                <span className="font-mono text-[13px]">{preset.label}</span>
                <span className="text-[11px] opacity-80">min</span>
              </span>
            </button>
          );
        })}
        <button
          onClick={props.onStart}
          className="flex-1 h-[38px] rounded-md text-[13px] font-medium bg-accent text-on-accent hover:brightness-110 transition-all"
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
  onChange: (v: string) => void;
  onSubmit: () => void;
}) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        props.onSubmit();
      }}
      className="flex gap-2 px-4"
    >
      <input
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        placeholder="Add a site..."
        aria-label="Add a site"
        className={`flex-1 min-w-0 h-9 bg-surface text-[13px] px-3 rounded-md border outline-none transition-colors ${
          props.error ? 'border-error' : 'border-field focus:border-fg-2'
        }`}
      />
      <button
        type="submit"
        className="h-9 px-3.5 rounded-md text-[13px] font-medium bg-raised text-fg hover:brightness-110 transition-all"
      >
        Add
      </button>
    </form>
  );
}

function BlockedList(props: {
  listRef: React.RefObject<HTMLUListElement | null>;
  domains: string[];
  visitsToday: Record<string, number>;
  strictActive: boolean;
  openTabs: OpenTab[];
  justAdded: string | null;
  onRemove: (domain: string) => void;
}) {
  const edges = useScrollEdges(props.listRef, props.domains.length);
  const tabIcons = new Map<string, string>();
  for (const t of props.openTabs) {
    if (t.favIconUrl) tabIcons.set(t.host, t.favIconUrl);
  }
  // Fade whichever edge has more rows behind it.
  const mask = `linear-gradient(to bottom, ${edges.top ? 'transparent' : 'black'} 0, black 16px, black calc(100% - 24px), ${edges.bottom ? 'transparent' : 'black'} 100%)`;
  return (
    <ul
      ref={props.listRef}
      className="flex-1 min-h-0 overflow-y-auto px-2 pt-2 pb-2"
      style={{ maskImage: mask, WebkitMaskImage: mask }}
    >
      {props.domains.map((domain) => (
        <BlockedRow
          key={domain}
          domain={domain}
          visits={props.visitsToday[domain] ?? 0}
          strictActive={props.strictActive}
          tabIconUrl={tabIcons.get(domain)}
          flash={domain === props.justAdded}
          onRemove={() => props.onRemove(domain)}
        />
      ))}
    </ul>
  );
}

// Rows have no hover fill: the row itself isn't clickable, only the ×.
function BlockedRow(props: {
  domain: string;
  visits: number;
  strictActive: boolean;
  tabIconUrl?: string;
  flash: boolean;
  onRemove: () => void;
}) {
  const visits = props.visits > 0 && (
    <span className="text-[11px] text-fg-3 tabular-nums whitespace-nowrap">
      {props.visits} today
    </span>
  );
  return (
    <li
      className={`group flex items-center gap-2.5 h-10 pl-2.5 pr-2 rounded-md ${
        props.flash
          ? 'animate-[row-flash_1200ms_var(--ease-out-custom)] motion-reduce:animate-none'
          : ''
      }`}
    >
      <SiteFavicon domain={props.domain} size={16} tabIconUrl={props.tabIconUrl} />
      <span className="text-[13px] text-fg truncate">{props.domain}</span>
      {props.strictActive ? (
        <span className="ml-auto flex items-center gap-2 shrink-0 text-fg-3">
          {visits}
          <span aria-label="Locked">
            <LockIcon size={13} />
          </span>
        </span>
      ) : (
        // Today's count sits where the × appears; hover or focus swaps them.
        <span className="ml-auto relative flex items-center justify-end h-6 min-w-6 shrink-0">
          {visits && (
            <span className="pr-1 group-hover:invisible group-focus-within:invisible">
              {visits}
            </span>
          )}
          <button
            onClick={props.onRemove}
            className="absolute right-0 top-0 inline-flex items-center justify-center w-6 h-6 rounded-xs text-fg-3 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 hover:text-fg hover:bg-[color:var(--color-fg)]/5 transition-all"
            aria-label={`Remove ${props.domain}`}
          >
            <CloseIcon size={14} />
          </button>
        </span>
      )}
    </li>
  );
}

function UndoToast(props: { domain: string; onUndo: () => void }) {
  return (
    <div
      role="status"
      className="absolute left-3 right-3 bottom-3 z-10 flex items-center justify-between h-9 pl-3 pr-1 rounded-md bg-raised border border-line shadow-lg shadow-black/30 text-[13px] animate-[fade-up_200ms_var(--ease-out-custom)] motion-reduce:animate-none"
    >
      <span className="text-fg-2 truncate">
        Removed <span className="text-fg">{props.domain}</span>
      </span>
      <button
        onClick={props.onUndo}
        className="h-7 px-2.5 rounded-sm text-accent font-medium hover:bg-surface transition-colors"
      >
        Undo
      </button>
    </div>
  );
}

// Whether a scroll container has hidden content above / below.
function useScrollEdges(
  ref: React.RefObject<HTMLElement | null>,
  contentKey: unknown,
) {
  const [edges, setEdges] = useState({ top: false, bottom: false });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const top = el.scrollTop > 0;
      const bottom = el.scrollTop + el.clientHeight < el.scrollHeight - 1;
      setEdges((prev) =>
        prev.top === top && prev.bottom === bottom ? prev : { top, bottom },
      );
    };
    update();
    el.addEventListener('scroll', update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => {
      el.removeEventListener('scroll', update);
      ro.disconnect();
    };
  }, [ref, contentKey]);
  return edges;
}
