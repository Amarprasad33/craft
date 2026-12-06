import { useEffect, useState } from 'react';
import {
  DONE_TTL_MS,
  formatColonTime,
  formatDurationShort,
  formatShortTime,
  formatTimeRemaining,
  normalizeDomain,
  type CompletedSession,
  type Session,
} from '../../lib/blocklist';
import { CoffeeIcon, SiteFavicon } from '../../lib/components';
import type { OpenTab } from '../types';

const ADDED_NOTE_MS = 2500;

export function SessionView(props: {
  session: Session;
  intent: string | null;
  blocklist: string[];
  openTabs: OpenTab[];
  confirmingStop: boolean;
  onStopClick: () => void;
  onConfirmStop: () => void;
  onCancelStop: () => void;
  onAddSite: (input: string) => Promise<string | null>;
}) {
  const now = Date.now();
  const remaining = props.session.endsAt - now;
  const total = props.session.durationMinutes * 60 * 1000;
  const elapsed = Math.max(0, Math.min(total, now - props.session.startedAt));
  const progress = Math.round((elapsed / total) * 100);
  const minutesLeft = Math.ceil(remaining / 60000);

  return (
    <div className="flex-1 flex flex-col items-center justify-center px-4 py-6">
      <div className="text-[11px] uppercase tracking-[0.14em] text-fg-3 font-semibold">
        Focus · {props.session.durationMinutes} min
      </div>
      <div className="font-mono text-[56px] leading-[64px] tracking-[-0.02em] tabular-nums text-fg mt-4 mb-1">
        {formatColonTime(remaining)}
      </div>
      <div className="text-[13px] text-fg-2">
        Blocking until {formatShortTime(props.session.endsAt)}. No pausing.
      </div>
      {props.intent && (
        <div className="mt-3 max-w-[300px] text-center text-[13px] leading-[18px] text-fg line-clamp-2 break-words">
          {props.intent}
        </div>
      )}
      <div className="w-full mt-5 h-[2px] bg-line rounded-pill overflow-hidden">
        <div
          className="h-full bg-accent transition-[width] duration-700"
          style={{ width: `${progress}%` }}
        />
      </div>

      {props.confirmingStop ? (
        <StopConfirm
          minutesLeft={minutesLeft}
          onCancel={props.onCancelStop}
          onConfirm={props.onConfirmStop}
        />
      ) : (
        <SessionFooter
          blocklist={props.blocklist}
          openTabs={props.openTabs}
          onStopClick={props.onStopClick}
          onAddSite={props.onAddSite}
        />
      )}
    </div>
  );
}

// No divider above: the progress bar already separates it. Esc keeps going.
function StopConfirm(props: {
  minutesLeft: number;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const onCancel = props.onCancel;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);

  return (
    <div className="w-full mt-5">
      <div className="text-[13px] text-fg-2 text-center mb-3">
        Stop now?{' '}
        <span className="text-fg font-medium">
          {props.minutesLeft} {props.minutesLeft === 1 ? 'minute' : 'minutes'}
        </span>{' '}
        were still yours.
      </div>
      <div className="flex gap-2">
        <button
          autoFocus
          onClick={props.onCancel}
          className="flex-1 h-9 rounded-md text-[13px] font-medium bg-accent text-on-accent hover:brightness-110 transition-all"
        >
          Keep going
        </button>
        <button
          onClick={props.onConfirm}
          className="flex-1 h-9 rounded-md text-[13px] bg-raised text-fg hover:brightness-110 transition-all"
        >
          Stop session
        </button>
      </div>
    </div>
  );
}

// Adding a site only tightens blocking, so it stays available mid-session
// (the moment a new distraction shows up): a field under the summary card.
function SessionFooter(props: {
  blocklist: string[];
  openTabs: OpenTab[];
  onStopClick: () => void;
  onAddSite: (input: string) => Promise<string | null>;
}) {
  const [input, setInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [addedNote, setAddedNote] = useState<string | null>(null);

  useEffect(() => {
    if (!addedNote) return;
    const id = window.setTimeout(() => setAddedNote(null), ADDED_NOTE_MS);
    return () => window.clearTimeout(id);
  }, [addedNote]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const domain = normalizeDomain(input);
    const err = await props.onAddSite(input);
    if (err) {
      setError(err);
      return;
    }
    setInput('');
    setError(null);
    if (domain) setAddedNote(`Added ${domain}`);
  };

  const count = props.blocklist.length;

  return (
    <>
      <div className="w-full mt-5 flex items-center gap-2.5 h-11 px-3 rounded-md bg-surface">
        <AvatarRow domains={props.blocklist.slice(0, 3)} openTabs={props.openTabs} />
        <span className="text-[13px] text-fg-2 truncate">
          {addedNote ?? `${count} ${count === 1 ? 'site' : 'sites'} blocked`}
        </span>
      </div>
      <form onSubmit={submit} className="w-full mt-3">
        <div className="flex gap-1.5">
          <input
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              if (error) setError(null);
            }}
            placeholder="Add a site to this session..."
            aria-label="Add a site to this session"
            className={`flex-1 min-w-0 h-9 bg-surface text-[13px] px-3 rounded-md border outline-none transition-colors ${
              error ? 'border-error' : 'border-field focus:border-fg-2'
            }`}
          />
          <button
            type="submit"
            className="h-9 px-3.5 rounded-md text-[13px] font-medium bg-raised text-fg hover:brightness-110 transition-all"
          >
            Add
          </button>
        </div>
        {error && <div className="pt-1.5 text-[11px] text-error">{error}</div>}
      </form>
      <button
        onClick={props.onStopClick}
        className="w-full mt-3 h-9 text-[13px] text-fg-2 hover:text-fg transition-colors"
      >
        Stop session
      </button>
    </>
  );
}

// A 2px ring in the card's color separates overlapping icons.
function AvatarRow({
  domains,
  openTabs,
}: {
  domains: string[];
  openTabs: OpenTab[];
}) {
  const tabIcons = new Map<string, string>();
  for (const t of openTabs) {
    if (t.favIconUrl) tabIcons.set(t.host, t.favIconUrl);
  }
  return (
    <span className="inline-flex -space-x-1 shrink-0">
      {domains.map((d) => (
        <SiteFavicon
          key={d}
          domain={d}
          size={18}
          tabIconUrl={tabIcons.get(d)}
          className="ring-2 ring-surface"
        />
      ))}
    </span>
  );
}

// "held off once" / "held off twice" / "held off 3 times".
function heldOff(n: number): string {
  if (n === 1) return 'held off once';
  if (n === 2) return 'held off twice';
  return `held off ${n} times`;
}

const RECAP_ROWS = 3;

export function SessionDoneView(props: {
  completed: CompletedSession;
  focusedTodayMinutes: number;
  // Only passed while a break is running.
  breakUntil: number | null;
  onBreak: () => void;
  onAnother: () => void;
  onDismiss: () => void;
}) {
  const now = Date.now();
  const bySite = Object.entries(props.completed.blockedBySite ?? {})
    .filter(([, n]) => n > 0)
    .sort((a, b) => b[1] - a[1]);
  const turnedAway = bySite.reduce((sum, [, n]) => sum + n, 0);
  // The recap stays up for its TTL, or until a running break ends.
  const clearsInMs = Math.max(
    DONE_TTL_MS - (now - props.completed.endsAt),
    props.breakUntil !== null ? props.breakUntil - now : 0,
  );
  const clearsInMin = Math.max(1, Math.ceil(clearsInMs / 60000));
  const minutes = props.completed.durationMinutes;

  return (
    <div className="flex-1 flex flex-col px-4 pt-6 pb-4">
      <div className="flex items-center gap-2">
        <span className="inline-block h-1.5 w-1.5 rounded-pill bg-done" />
        <span className="text-[11px] leading-4 uppercase tracking-[0.14em] font-semibold text-fg-3">
          Session done · {formatShortTime(props.completed.endsAt)}
        </span>
      </div>
      <h2 className="mt-1.5 text-[24px] leading-[30px] font-semibold tracking-[-0.02em]">
        {minutes} minutes back.
      </h2>

      <div className="mt-4 px-3 py-2.5 rounded-[10px] bg-surface">
        <div className="text-[11px] leading-4 uppercase tracking-[0.14em] font-semibold text-fg-3">
          While you worked
        </div>
        <div className="mt-1">
          {bySite.length === 0 ? (
            <div className="h-8 flex items-center text-[13px] text-fg-2">
              No visits to blocked sites.
            </div>
          ) : (
            bySite.slice(0, RECAP_ROWS).map(([domain, n]) => (
              <div key={domain} className="h-8 flex items-center gap-2.5">
                <SiteFavicon domain={domain} size={16} />
                <span className="flex-1 min-w-0 truncate text-[13px] text-fg">{domain}</span>
                <span className="text-[11px] text-fg-3 whitespace-nowrap">{heldOff(n)}</span>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="mt-3 flex border-y border-line">
        <div className="flex-1 py-2.5">
          <div className="font-mono text-[24px] leading-[30px] tabular-nums">{turnedAway}</div>
          <div className="text-[11px] text-fg-3">
            {turnedAway === 1 ? 'visit' : 'visits'} turned away
          </div>
        </div>
        <div className="flex-1 py-2.5 pl-3.5 border-l border-line">
          <div className="font-mono text-[24px] leading-[30px] tabular-nums">
            {formatDurationShort(props.focusedTodayMinutes * 60000)}
          </div>
          <div className="text-[11px] text-fg-3">focused today</div>
        </div>
      </div>

      {/* Pushes the actions to the bottom, min 16px gap. */}
      <div className="flex-1 min-h-4" />

      <div className="flex gap-2">
        {props.breakUntil !== null ? (
          // While the break runs, its button becomes the countdown.
          <div
            role="status"
            className="flex-1 h-10 inline-flex items-center justify-center gap-2 rounded-md text-[13px] font-medium tabular-nums bg-accent-tint text-accent"
          >
            <CoffeeIcon size={14} />
            Break · {formatTimeRemaining(props.breakUntil - now)}
          </div>
        ) : (
          <button
            onClick={props.onBreak}
            className="flex-1 h-10 inline-flex items-center justify-center gap-2 rounded-md text-[13px] font-medium bg-accent text-on-accent hover:brightness-110 transition-all"
          >
            <CoffeeIcon size={14} />
            5-min break
          </button>
        )}
        <button
          onClick={props.onAnother}
          className="flex-1 h-10 rounded-md text-[13px] font-medium border border-line text-fg hover:bg-surface transition-colors"
        >
          Another {minutes}
        </button>
      </div>
      <div className="mt-2 flex items-center justify-between text-[11px] text-fg-3">
        <span>Blocking stays on during the break.</span>
        <button onClick={props.onDismiss} className="text-fg-2 hover:text-fg transition-colors">
          Done
        </button>
      </div>
      <div className="mt-1 text-[11px] text-fg-3">
        This recap clears itself in {clearsInMin} {clearsInMin === 1 ? 'minute' : 'minutes'}.
      </div>
    </div>
  );
}
