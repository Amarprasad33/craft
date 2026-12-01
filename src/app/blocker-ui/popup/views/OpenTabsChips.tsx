import { useState } from 'react';
import type { OpenTab } from '../types';

export function OpenTabsChips(props: {
  openTabs: OpenTab[];
  blocklist: string[];
  onAddDomain: (domain: string) => void;
}) {
  const available = props.openTabs.filter(
    (t) => !props.blocklist.includes(t.host),
  );
  if (available.length === 0) return null;

  return (
    <section className="px-4 py-3.5 border-b border-line">
      <div className="text-[10px] uppercase tracking-[0.18em] text-fg-2 font-semibold mb-2">
        From open tabs
      </div>
      <div className="flex flex-wrap gap-1.5">
        {available.slice(0, 8).map((t) => (
          <OpenTabChip
            key={t.host}
            openTab={t}
            onClick={() => props.onAddDomain(t.host)}
          />
        ))}
        {available.length > 8 && (
          <span className="text-[11px] text-fg-3 self-center pl-1">
            +{available.length - 8} more
          </span>
        )}
      </div>
    </section>
  );
}

export function OpenTabChip({
  openTab,
  onClick,
}: {
  openTab: OpenTab;
  onClick: () => void;
}) {
  const [iconOk, setIconOk] = useState(true);
  const showIcon = openTab.favIconUrl && iconOk;

  return (
    <button
      onClick={onClick}
      className="inline-flex items-center gap-1.5 text-[11px] pl-1.5 pr-2 h-6 rounded-sm bg-surface border border-line text-fg-2 hover:text-fg hover:bg-raised transition-colors"
    >
      {showIcon ? (
        <img
          src={openTab.favIconUrl}
          alt=""
          width={12}
          height={12}
          onError={() => setIconOk(false)}
          className="rounded-[2px] shrink-0"
        />
      ) : (
        <span className="text-fg-3 text-[13px] leading-none w-3 text-center">
          +
        </span>
      )}
      {openTab.host}
    </button>
  );
}
