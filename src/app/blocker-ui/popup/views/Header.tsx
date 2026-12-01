import { useEffect, useRef } from 'react';
import { Brand, LockIcon, PauseIcon } from '../../lib/components';
import {
  STRICT_PRESETS,
  formatShortTime,
  type StrictMode,
} from '../../lib/blocklist';
import type { Tab } from '../types';

type Props = {
  tab: Tab;
  onTab: (t: Tab) => void;
  sessionActive: boolean;
  strictActive: boolean;
  strict: StrictMode | null;
  isPaused: boolean;
  pillMenuOpen: boolean;
  onPillClick: () => void;
  onPause: () => void;
  onStrict: (ms: number | null) => void;
  onClosePillMenu: () => void;
};

export function Header(props: Props) {
  return (
    <header className="relative border-b border-line">
      <div className="flex items-center gap-3 px-4 py-3">
        <Brand size={22} showText={false} />
        <nav className="flex items-center gap-4 ml-1">
          <TabButton
            active={props.tab === 'sites'}
            onClick={() => props.onTab('sites')}
          >
            Sites
          </TabButton>
          <TabButton
            active={props.tab === 'schedules'}
            onClick={() => props.onTab('schedules')}
          >
            Schedules
          </TabButton>
        </nav>
        <div className="ml-auto">
          <StatusPill
            sessionActive={props.sessionActive}
            strictActive={props.strictActive}
            strict={props.strict}
            isPaused={props.isPaused}
            onClick={props.onPillClick}
          />
        </div>
      </div>

      {props.pillMenuOpen && (
        <PillMenu
          onPause={props.onPause}
          onStrict={props.onStrict}
          onClose={props.onClosePillMenu}
        />
      )}
    </header>
  );
}

function TabButton(props: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={props.onClick}
      className={`text-[13px] tracking-tight transition-colors ${
        props.active ? 'text-fg font-medium' : 'text-fg-2 hover:text-fg'
      }`}
    >
      {props.children}
    </button>
  );
}

function StatusPill(props: {
  sessionActive: boolean;
  strictActive: boolean;
  strict: StrictMode | null;
  isPaused: boolean;
  onClick: () => void;
}) {
  if (props.sessionActive) {
    return (
      <span className="inline-flex items-center gap-1.5 h-6 px-2.5 rounded-pill text-[12px] font-medium whitespace-nowrap bg-[color:var(--color-accent)]/12 text-[color:var(--color-accent)]">
        <LockIcon size={11} />
        In session
      </span>
    );
  }
  if (props.strictActive && props.strict) {
    return (
      <span className="inline-flex items-center gap-1.5 h-6 px-2.5 rounded-pill text-[12px] font-medium whitespace-nowrap bg-[color:var(--color-strict)]/10 text-[color:var(--color-strict)]">
        <LockIcon size={11} />
        Strict until {formatShortTime(props.strict.until)}
      </span>
    );
  }
  if (props.isPaused) {
    return (
      <button
        onClick={props.onClick}
        className="inline-flex items-center gap-1.5 h-6 px-2.5 rounded-pill text-[12px] font-medium whitespace-nowrap bg-[color:var(--color-paused)]/10 text-[color:var(--color-paused)] transition-opacity hover:opacity-90"
      >
        <PauseIcon size={11} />
        Paused
      </button>
    );
  }
  return (
    <button
      onClick={props.onClick}
      className="inline-flex items-center gap-1.5 h-6 px-2.5 rounded-pill text-[12px] font-medium whitespace-nowrap border border-line text-fg transition-colors hover:bg-surface"
    >
      <span className="inline-block h-[5px] w-[5px] rounded-pill bg-fg" />
      Blocking
    </button>
  );
}

function PillMenu(props: {
  onPause: () => void;
  onStrict: (ms: number | null) => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (!ref.current) return;
      if (!ref.current.contains(e.target as Node)) props.onClose();
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [props]);

  return (
    <div
      ref={ref}
      className="absolute right-3 top-[52px] z-10 w-[220px] rounded-md bg-raised border border-line shadow-lg shadow-black/40 py-1 animate-[slide-down_120ms_ease-out] overflow-hidden"
    >
      <MenuItem icon={<PauseIcon size={12} />} onClick={props.onPause}>
        Pause blocking
      </MenuItem>
      <div className="h-px bg-line my-1" />
      {STRICT_PRESETS.map((p) => (
        <MenuItem
          key={p.label}
          icon={<LockIcon size={12} />}
          onClick={() => props.onStrict(p.ms)}
        >
          {p.label}
        </MenuItem>
      ))}
    </div>
  );
}

function MenuItem(props: {
  icon: React.ReactNode;
  children: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      onClick={props.onClick}
      className="w-full flex items-center gap-2.5 px-3 py-1.5 text-[12px] text-fg hover:bg-surface transition-colors text-left"
    >
      <span className="text-fg-3">{props.icon}</span>
      {props.children}
    </button>
  );
}
