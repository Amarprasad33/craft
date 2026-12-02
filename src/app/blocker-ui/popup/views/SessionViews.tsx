import {
  formatColonTime,
  formatShortTime,
  type Session,
} from '../../lib/blocklist';
import { SiteFavicon } from '../../lib/components';
import type { OpenTab } from '../types';

export function SessionView(props: {
  session: Session;
  intent: string | null;
  blocklist: string[];
  openTabs: OpenTab[];
  confirmingStop: boolean;
  onStopClick: () => void;
  onConfirmStop: () => void;
  onCancelStop: () => void;
}) {
  const now = Date.now();
  const remaining = props.session.endsAt - now;
  const total = props.session.durationMinutes * 60 * 1000;
  const elapsed = Math.max(0, Math.min(total, now - props.session.startedAt));
  const progress = Math.round((elapsed / total) * 100);
  const minutesLeft = Math.ceil(remaining / 60000);

  return (
    <div className="pt-7 pb-4 px-4 flex flex-col items-center">
      <div className="text-[10px] uppercase tracking-[0.18em] text-fg-3 font-semibold">
        Focus · {props.session.durationMinutes} min
      </div>
      <div className="font-mono text-[56px] leading-[64px] tracking-[-0.02em] tabular-nums text-fg mt-4 mb-1">
        {formatColonTime(remaining)}
      </div>
      <div className="text-[13px] text-fg-2">
        Blocking until {formatShortTime(props.session.endsAt)}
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
        />
      )}
    </div>
  );
}

function StopConfirm(props: {
  minutesLeft: number;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div className="w-full mt-5 pt-4 border-t border-line">
      <div className="text-[12px] text-fg-2 text-center mb-3">
        Stop now?{' '}
        <span className="text-fg font-medium">
          {props.minutesLeft} {props.minutesLeft === 1 ? 'minute' : 'minutes'}
        </span>{' '}
        were still yours.
      </div>
      <div className="flex gap-2">
        <button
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

function SessionFooter(props: {
  blocklist: string[];
  openTabs: OpenTab[];
  onStopClick: () => void;
}) {
  return (
    <>
      <div className="w-full mt-5 flex items-center justify-between px-3 py-2 rounded-md bg-surface">
        <span className="flex items-center gap-2.5">
          <AvatarRow
            domains={props.blocklist.slice(0, 3)}
            openTabs={props.openTabs}
          />
          <span className="text-[12px] text-fg-2">
            {props.blocklist.length}{' '}
            {props.blocklist.length === 1 ? 'site' : 'sites'} blocked
          </span>
        </span>
        <span className="text-[11px] text-fg-3">Pause is off</span>
      </div>
      <button
        onClick={props.onStopClick}
        className="w-full mt-3 h-9 text-[13px] text-fg-2 hover:text-fg transition-colors"
      >
        Stop session
      </button>
    </>
  );
}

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
    <span className="inline-flex -space-x-1">
      {domains.map((d) => (
        <SiteFavicon
          key={d}
          domain={d}
          size={18}
          tabIconUrl={tabIcons.get(d)}
        />
      ))}
    </span>
  );
}

export function SessionDoneView(props: {
  completed: Session;
  onAnother: () => void;
  onDismiss: () => void;
}) {
  return (
    <div className="px-4 py-5">
      <div className="flex items-center gap-2 text-[11px] text-fg-3 mb-3">
        <span className="inline-block h-1.5 w-1.5 rounded-pill bg-[color:var(--color-done)]" />
        <span className="uppercase tracking-[0.18em] font-semibold text-fg-2">
          Session done
        </span>
        <span>·</span>
        <span>{formatShortTime(props.completed.endsAt)}</span>
      </div>
      <h2 className="text-[30px] leading-[32px] font-semibold tracking-[-0.02em] mb-5">
        {props.completed.durationMinutes} minutes back.
      </h2>
      <div className="flex gap-2">
        <button
          onClick={props.onAnother}
          className="flex-1 h-9 rounded-md text-[13px] font-medium bg-accent text-on-accent hover:brightness-110 transition-all"
        >
          Another {props.completed.durationMinutes}
        </button>
        <button
          onClick={props.onDismiss}
          className="h-9 px-5 rounded-md text-[13px] bg-raised text-fg hover:brightness-110 transition-all"
        >
          Done
        </button>
      </div>
    </div>
  );
}
