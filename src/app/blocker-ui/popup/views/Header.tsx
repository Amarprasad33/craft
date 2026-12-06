import { useEffect, useRef, useState } from 'react';
import {
  Brand,
  ChevronDownIcon,
  LockIcon,
  PauseIcon,
} from '../../lib/components';
import {
  PAUSE_PRESETS,
  STRICT_PRESETS,
  formatDurationShort,
  formatShortTime,
  formatTimeRemaining,
  strictUntil,
  type StrictMode,
} from '../../lib/blocklist';

type Props = {
  hasSites: boolean;
  sessionActive: boolean;
  // Only passed while active.
  strict: StrictMode | null;
  pausedUntil: number | null;
  menuOpen: boolean;
  // Index into STRICT_PRESETS to open the menu on its confirm step.
  initialConfirm?: number | null;
  onToggleMenu: () => void;
  onCloseMenu: () => void;
  onPause: (ms: number) => void;
  onStrict: (ms: number | null) => void;
};

// Fixed 52px row so the header never changes height between states.
export function Header(props: Props) {
  const pillRef = useRef<HTMLButtonElement>(null);
  return (
    <header className="relative shrink-0 border-b border-line">
      <div className="flex items-center justify-between h-[52px] px-4">
        <Brand size={22} />
        <div className="flex items-center">
          <StatusPill {...props} pillRef={pillRef} />
        </div>
      </div>

      {props.menuOpen && (
        <PillMenu
          initialConfirm={props.initialConfirm ?? null}
          onPause={props.onPause}
          onStrict={props.onStrict}
          onClose={(refocus) => {
            props.onCloseMenu();
            if (refocus) pillRef.current?.focus();
          }}
        />
      )}
    </header>
  );
}

// One rule: a chevron means the pill opens a menu. Every other look is a
// plain status label.
function StatusPill(
  props: Props & { pillRef: React.RefObject<HTMLButtonElement | null> },
) {
  const base =
    'inline-flex items-center gap-1.5 h-6 px-2.5 rounded-pill text-[11px] font-medium whitespace-nowrap';

  if (props.sessionActive) {
    return (
      <span className={`${base} bg-accent-tint text-accent`}>
        <LockIcon size={11} />
        In session
      </span>
    );
  }
  if (props.strict) {
    return (
      <span className={`${base} bg-fg text-ground`}>
        <LockIcon size={11} />
        Strict until {formatShortTime(props.strict.until)}
      </span>
    );
  }
  if (props.pausedUntil !== null) {
    return (
      <span className={`${base} tabular-nums bg-paused-tint text-paused`}>
        <PauseIcon size={11} />
        Paused · {formatTimeRemaining(props.pausedUntil - Date.now())}
      </span>
    );
  }
  // Nothing to block yet: no status to report.
  if (!props.hasSites) return null;
  return (
    <button
      ref={props.pillRef}
      onClick={props.onToggleMenu}
      aria-haspopup="menu"
      aria-expanded={props.menuOpen}
      className={`${base} pr-2 border border-line text-fg transition-colors hover:bg-surface ${props.menuOpen ? 'bg-surface' : ''}`}
    >
      <span className="inline-block h-[5px] w-[5px] rounded-pill bg-accent" />
      Blocking
      <span className="text-fg-2">
        <ChevronDownIcon size={12} />
      </span>
    </button>
  );
}

function PillMenu(props: {
  initialConfirm: number | null;
  onPause: (ms: number) => void;
  onStrict: (ms: number | null) => void;
  onClose: (refocus: boolean) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [confirm, setConfirm] = useState<number | null>(props.initialConfirm);
  const onClose = props.onClose;

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [onClose]);

  // Focus the first item whenever the menu (or its confirm step) opens.
  useEffect(() => {
    ref.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
  }, [confirm]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      if (confirm !== null) setConfirm(null);
      else onClose(true);
      return;
    }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const items = Array.from(
      ref.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [],
    );
    const i = items.indexOf(document.activeElement as HTMLElement);
    const next = e.key === 'ArrowDown' ? i + 1 : i - 1;
    items[(next + items.length) % items.length]?.focus();
  };

  const now = Date.now();

  return (
    <div
      ref={ref}
      role="menu"
      aria-label="Blocking options"
      onKeyDown={onKeyDown}
      className="absolute right-3 top-[46px] z-20 w-[248px] rounded-md bg-raised border border-line shadow-lg shadow-black/40 overflow-hidden animate-[slide-down_120ms_var(--ease-out-custom)] motion-reduce:animate-none"
    >
      {confirm !== null ? (
        <StrictConfirm
          preset={STRICT_PRESETS[confirm]}
          onConfirm={() => props.onStrict(STRICT_PRESETS[confirm].ms)}
          onCancel={() => setConfirm(null)}
        />
      ) : (
        <div className="py-1">
          <MenuLabel>Lock in</MenuLabel>
          {STRICT_PRESETS.map((p, i) => {
            const until = strictUntil(p.ms);
            return (
              <MenuItem
                key={p.label}
                icon={<LockIcon size={12} />}
                // "Until midnight" shows how long that really is (after
                // 00:00 it's most of a day); timed presets show the end time.
                meta={
                  p.ms === null
                    ? formatDurationShort(until - now)
                    : `until ${formatShortTime(until)}`
                }
                onClick={() => setConfirm(i)}
              >
                {p.label}
              </MenuItem>
            );
          })}
          <div className="h-px bg-line my-1" />
          <MenuLabel>Take a break</MenuLabel>
          {PAUSE_PRESETS.map((p) => (
            <MenuItem
              key={p.label}
              icon={<PauseIcon size={12} />}
              meta={`until ${formatShortTime(now + p.ms)}`}
              onClick={() => props.onPause(p.ms)}
            >
              {p.label}
            </MenuItem>
          ))}
        </div>
      )}
    </div>
  );
}

function StrictConfirm(props: {
  preset: (typeof STRICT_PRESETS)[number];
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const until = strictUntil(props.preset.ms);
  return (
    <div className="p-3">
      <div className="text-[13px] font-medium text-fg">
        Lock until {formatShortTime(until)}?
      </div>
      <p className="mt-1 text-[11px] leading-[16px] text-fg-2">
        No pausing and no removing sites for{' '}
        {formatDurationShort(until - Date.now())}. You can still add sites.
      </p>
      <div className="mt-3 flex items-center gap-3">
        <button
          role="menuitem"
          onClick={props.onConfirm}
          className="h-8 px-3 rounded-md bg-fg text-ground text-[13px] font-medium hover:opacity-90 transition-opacity"
        >
          Lock it
        </button>
        <button
          role="menuitem"
          onClick={props.onCancel}
          className="h-8 px-1 text-[13px] text-fg-2 hover:text-fg transition-colors"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}

function MenuLabel(props: { children: React.ReactNode }) {
  return (
    <div className="px-3 pt-1.5 pb-1 text-[11px] uppercase tracking-[0.14em] text-fg-3 font-semibold">
      {props.children}
    </div>
  );
}

function MenuItem(props: {
  icon: React.ReactNode;
  meta: string;
  children: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      role="menuitem"
      onClick={props.onClick}
      className="w-full flex items-center gap-2.5 h-8 px-3 text-[13px] text-fg hover:bg-surface focus-visible:bg-surface outline-none transition-colors text-left"
    >
      <span className="text-fg-3">{props.icon}</span>
      {props.children}
      <span className="ml-auto text-[11px] text-fg-3 tabular-nums">
        {props.meta}
      </span>
    </button>
  );
}
