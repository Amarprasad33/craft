import {
  isPauseActive,
  isSessionActive,
  isStrictActive,
  type Session,
  type StrictMode,
} from './blocklist';

// What the toolbar icon's badge shows, so state is visible without opening
// the popup. Colors are literal hex: chrome.action takes colors, not CSS vars,
// and the badge sits on Chrome's toolbar, not on the popup's theme.
export type Badge = { text: string; background: string; color: string };

export function badgeFor(state: {
  blocklistCount: number;
  session: Session | null;
  strict: StrictMode | null;
  pausedUntil: number | null;
}): Badge | null {
  const now = Date.now();
  if (isSessionActive(state.session)) {
    // Minutes left, e.g. "18".
    const minutes = Math.ceil((state.session.endsAt - now) / 60000);
    return { text: String(minutes), background: '#A3B8FF', color: '#0A0A0A' };
  }
  if (isStrictActive(state.strict)) {
    // Time left, e.g. "4h" or "47m".
    const minutes = Math.ceil((state.strict.until - now) / 60000);
    const text = minutes >= 60 ? `${Math.ceil(minutes / 60)}h` : `${minutes}m`;
    return { text, background: '#FAFAFA', color: '#0A0A0A' };
  }
  if (isPauseActive(state.pausedUntil) && state.blocklistCount > 0) {
    return { text: 'OFF', background: '#E8C468', color: '#0A0A0A' };
  }
  // Plain always-on blocking (or nothing to block): no badge.
  return null;
}
