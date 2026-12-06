import { useEffect, useReducer, useRef, useState } from 'react';
import { isDoneFresh } from '../lib/blocklist';
import { badgeFor, type Badge } from '../lib/badge';
import { useBlockerStore, type StoreSeed } from './state';
import { Header } from './views/Header';
import { SitesView } from './views/SitesView';
import { EmptyView } from './views/EmptyView';
import { SessionView, SessionDoneView } from './views/SessionViews';
import type { OpenTab } from './types';

// Seed, open tabs and initial UI state come from the craft stage
// instead of chrome.storage / chrome.tabs. `onBadge` lets the stage draw the
// toolbar badge (extension: the background worker sets it from badgeFor).
export type PopupProps = {
  seed: StoreSeed;
  openTabs: OpenTab[];
  initialMenu?: 'open' | 'confirm-strict';
  initialConfirmingStop?: boolean;
  onBadge?: (badge: Badge | null) => void;
};

type View = 'loading' | 'session' | 'done' | 'empty' | 'sites';

function App({
  seed,
  openTabs,
  initialMenu,
  initialConfirmingStop = false,
  onBadge,
}: PopupProps) {
  const store = useBlockerStore(seed);
  // null = use the remembered duration from storage.
  const [pickedDuration, setPickedDuration] = useState<number | null>(null);
  const [menuOpen, setMenuOpen] = useState(initialMenu !== undefined);
  const [confirmingStop, setConfirmingStop] = useState(initialConfirmingStop);
  const [, forceTick] = useReducer((x: number) => x + 1, 0);

  const selectedDuration = pickedDuration ?? store.lastDuration;
  const doneFresh = isDoneFresh(store.justCompleted);
  // A running break keeps the recap up past its TTL; the break lives there.
  const doneVisible = doneFresh || (!!store.justCompleted && store.breakActive);
  const showDone = !store.sessionActive && !store.strictActive && doneVisible;
  const menuAvailable =
    store.blocklist.length > 0 &&
    !store.sessionActive &&
    !store.strictActive &&
    !store.isPaused;

  useEffect(() => {
    if (!store.sessionActive) setConfirmingStop(false);
  }, [store.sessionActive]);

  // The menu only belongs to the plain "Blocking" pill.
  useEffect(() => {
    if (!menuAvailable) setMenuOpen(false);
  }, [menuAvailable]);

  // A Done screen past its TTL (and break) is stale: clear it so Sites shows.
  useEffect(() => {
    if (store.justCompleted && !doneVisible) void store.dismissDone();
  }, [store, doneVisible]);

  // Tick every second while anything time-based is on screen: countdowns,
  // progress bar, pause end, break, Done expiry.
  const ticking =
    store.sessionActive || store.strictActive || store.isPaused || doneVisible;
  useEffect(() => {
    if (!ticking) return;
    const id = window.setInterval(() => forceTick(), 1000);
    return () => window.clearInterval(id);
  }, [ticking]);

  const badge = badgeFor({
    blocklistCount: store.blocklist.length,
    session: store.session,
    strict: store.strict,
    pausedUntil: store.pausedUntil,
  });
  const onBadgeRef = useRef(onBadge);
  useEffect(() => {
    onBadgeRef.current = onBadge;
  });
  const badgeKey = badge ? `${badge.text}|${badge.background}` : '';
  useEffect(() => {
    onBadgeRef.current?.(badge);
    // badgeKey captures every visible change to `badge`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [badgeKey]);

  const view: View = !store.ready
    ? 'loading'
    : store.sessionActive && store.session
      ? 'session'
      : showDone
        ? 'done'
        : store.blocklist.length === 0
          ? 'empty'
          : 'sites';

  // Crossfade when the view changes, but not on the popup's first paint (the
  // popup should open instantly). Kept in a ref so later re-renders (ticks,
  // storage events) don't cut the animation short.
  const viewAnim = useRef({ view, animate: false });
  if (viewAnim.current.view !== view) {
    viewAnim.current = { view, animate: viewAnim.current.view !== 'loading' };
  }

  return (
    // 440px floor and 600px ceiling (Chrome's popup cap): the window barely
    // resizes between states, and only the blocked list ever scrolls.
    <main className="relative w-[360px] min-h-[440px] max-h-[600px] flex flex-col bg-ground text-fg font-sans selection:bg-accent/30">
      {view !== 'loading' && (
        <>
          <Header
            hasSites={store.blocklist.length > 0}
            sessionActive={store.sessionActive}
            strict={store.strictActive ? store.strict : null}
            pausedUntil={store.isPaused ? store.pausedUntil : null}
            menuOpen={menuOpen}
            initialConfirm={initialMenu === 'confirm-strict' ? 1 : null}
            onToggleMenu={() => setMenuOpen((v) => !v)}
            onCloseMenu={() => setMenuOpen(false)}
            onPause={(ms) => {
              void store.pauseFor(ms);
              setMenuOpen(false);
            }}
            onStrict={(ms) => {
              void store.startStrict(ms);
              setMenuOpen(false);
            }}
          />

          <div
            key={view}
            className={`flex-1 min-h-0 flex flex-col ${
              viewAnim.current.animate
                ? 'animate-[fade-in_180ms_var(--ease-out-custom)] motion-reduce:animate-none'
                : ''
            }`}
          >
            {view === 'session' && store.session ? (
              <SessionView
                session={store.session}
                intent={store.intent}
                blocklist={store.blocklist}
                openTabs={openTabs}
                confirmingStop={confirmingStop}
                onStopClick={() => setConfirmingStop(true)}
                onConfirmStop={() => void store.stopSession()}
                onCancelStop={() => setConfirmingStop(false)}
                onAddSite={store.addSite}
              />
            ) : view === 'done' && store.justCompleted ? (
              <SessionDoneView
                completed={store.justCompleted}
                focusedTodayMinutes={store.focusedTodayMinutes}
                breakUntil={store.breakActive ? store.breakUntil : null}
                onBreak={() => void store.startBreak()}
                onAnother={() =>
                  void store.startSession(store.justCompleted!.durationMinutes)
                }
                onDismiss={() => void store.dismissDone()}
              />
            ) : view === 'empty' ? (
              <EmptyView
                openTabs={openTabs}
                onAddSite={store.addSite}
                onAddDomain={store.addDomainDirect}
              />
            ) : (
              <SitesView
                blocklist={store.blocklist}
                visitsToday={store.visitsToday}
                pausedUntil={store.isPaused ? store.pausedUntil : null}
                strict={store.strictActive ? store.strict : null}
                openTabs={openTabs}
                selectedDuration={selectedDuration}
                onSelectDuration={(m) => {
                  setPickedDuration(m);
                  void store.setLastDuration(m);
                }}
                onStartFocus={() => void store.startSession(selectedDuration)}
                onResume={() => void store.resume()}
                onAddSite={store.addSite}
                onAddDomain={store.addDomainDirect}
                onRemove={store.removeSite}
                onRestore={store.restoreSite}
              />
            )}
          </div>
        </>
      )}
    </main>
  );
}

export default App;
