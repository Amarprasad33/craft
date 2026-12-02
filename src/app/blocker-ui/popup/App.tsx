import { useEffect, useReducer, useState } from 'react';
import { DURATION_PRESETS } from '../lib/blocklist';
import { ClockIcon } from '../lib/components';
import { useBlockerStore, type StoreSeed } from './state';
import { Header } from './views/Header';
import { SitesView } from './views/SitesView';
import { EmptyView } from './views/EmptyView';
import { SessionView, SessionDoneView } from './views/SessionViews';
import type { OpenTab, Tab } from './types';

// Seed, open tabs and initial UI state come from the craft stage
// instead of chrome.storage / chrome.tabs.
export type PopupProps = {
  seed: StoreSeed;
  openTabs: OpenTab[];
  initialTab?: Tab;
  initialPillMenuOpen?: boolean;
  initialConfirmingStop?: boolean;
};

function App({
  seed,
  openTabs,
  initialTab = 'sites',
  initialPillMenuOpen = false,
  initialConfirmingStop = false,
}: PopupProps) {
  const store = useBlockerStore(seed);
  const [tab, setTab] = useState<Tab>(initialTab);
  const [selectedDuration, setSelectedDuration] = useState<number>(
    DURATION_PRESETS[0].minutes,
  );
  const [pillMenuOpen, setPillMenuOpen] = useState(initialPillMenuOpen);
  const [confirmingStop, setConfirmingStop] = useState(initialConfirmingStop);
  const [, forceTick] = useReducer((x: number) => x + 1, 0);

  useEffect(() => {
    if (!store.sessionActive) setConfirmingStop(false);
  }, [store.sessionActive]);

  // Tick every second so the countdown + progress bar re-render.
  useEffect(() => {
    if (!store.sessionActive && !store.strictActive) return;
    const id = window.setInterval(() => forceTick(), 1000);
    return () => window.clearInterval(id);
  }, [store.sessionActive, store.strictActive]);

  const handlePillClick = () => {
    if (store.sessionActive || store.strictActive) return;
    if (store.isPaused) {
      void store.setPaused(false);
      return;
    }
    setPillMenuOpen((v) => !v);
  };

  const showDone =
    !store.sessionActive && !store.strictActive && !!store.justCompleted;

  return (
    <main className="w-[360px] bg-ground text-fg font-sans selection:bg-accent/30">
      <Header
        tab={tab}
        onTab={setTab}
        sessionActive={store.sessionActive}
        strictActive={store.strictActive}
        strict={store.strict}
        isPaused={store.isPaused}
        pillMenuOpen={pillMenuOpen}
        onPillClick={handlePillClick}
        onPause={() => {
          void store.setPaused(true);
          setPillMenuOpen(false);
        }}
        onStrict={(ms) => {
          void store.startStrict(ms);
          setPillMenuOpen(false);
        }}
        onClosePillMenu={() => setPillMenuOpen(false)}
      />

      {tab === 'schedules' ? (
        <SchedulesPlaceholder />
      ) : store.sessionActive && store.session ? (
        <SessionView
          session={store.session}
          intent={store.intent}
          blocklist={store.blocklist}
          openTabs={openTabs}
          confirmingStop={confirmingStop}
          onStopClick={() => setConfirmingStop(true)}
          onConfirmStop={() => void store.stopSession()}
          onCancelStop={() => setConfirmingStop(false)}
        />
      ) : showDone && store.justCompleted ? (
        <SessionDoneView
          completed={store.justCompleted}
          onAnother={() =>
            void store.startSession(store.justCompleted!.durationMinutes)
          }
          onDismiss={() => void store.dismissDone()}
        />
      ) : store.blocklist.length === 0 ? (
        <EmptyView
          openTabs={openTabs}
          onAddSite={store.addSite}
          onAddDomain={store.addDomainDirect}
        />
      ) : (
        <SitesView
          blocklist={store.blocklist}
          isPaused={store.isPaused}
          strictActive={store.strictActive}
          strict={store.strict}
          openTabs={openTabs}
          selectedDuration={selectedDuration}
          onSelectDuration={setSelectedDuration}
          onStartFocus={() => void store.startSession(selectedDuration)}
          onResume={() => void store.setPaused(false)}
          onAddSite={store.addSite}
          onAddDomain={store.addDomainDirect}
          onRemove={store.removeSite}
        />
      )}
    </main>
  );
}

function SchedulesPlaceholder() {
  return (
    <div className="px-4 py-10 text-center">
      <div className="inline-flex text-fg-3">
        <ClockIcon size={16} />
      </div>
      <h2 className="text-[14px] font-medium mt-3 mb-1">Schedules</h2>
      <p className="text-[12px] text-fg-2 leading-relaxed">
        Daily focus windows are coming next.
        <br />
        Use focus sessions in the meantime.
      </p>
    </div>
  );
}

export default App;
