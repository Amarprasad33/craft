import { useState } from 'react';
import { SiteFavicon } from '../../lib/components';
import type { OpenTab } from '../types';

// Inline row inside the Blocked section, under the add field. Shows a few
// chips so the section stays short; "+N more" expands the rest.
const INLINE_LIMIT = 3;
const MAX_CHIPS = 8;

export function OpenTabsChips(props: {
  openTabs: OpenTab[];
  blocklist: string[];
  onAddDomain: (domain: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const available = props.openTabs
    .filter((t) => !props.blocklist.includes(t.host))
    .slice(0, MAX_CHIPS);
  if (available.length === 0) return null;

  const shown = expanded ? available : available.slice(0, INLINE_LIMIT);
  const hidden = available.length - shown.length;

  return (
    <div className="flex flex-wrap items-center gap-1.5 px-4 mt-2.5">
      <span className="text-[11px] text-fg-3 mr-0.5">Open tabs</span>
      {shown.map((t) => (
        <OpenTabChip
          key={t.host}
          openTab={t}
          onClick={() => props.onAddDomain(t.host)}
        />
      ))}
      {hidden > 0 && (
        <button
          onClick={() => setExpanded(true)}
          className="h-6 px-1 text-[11px] text-fg-3 hover:text-fg transition-colors"
        >
          +{hidden} more
        </button>
      )}
    </div>
  );
}

// Always shows an icon: the tab's own favicon, then the local cache, then the
// letter avatar (no "+" stand-in).
export function OpenTabChip({
  openTab,
  onClick,
}: {
  openTab: OpenTab;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      title={`Block ${openTab.host}`}
      className="inline-flex items-center gap-1.5 text-[11px] pl-1.5 pr-2 h-6 rounded-sm bg-surface border border-line text-fg-2 hover:text-fg hover:bg-raised transition-colors"
    >
      <SiteFavicon domain={openTab.host} size={12} tabIconUrl={openTab.favIconUrl} />
      {openTab.host}
    </button>
  );
}
