// 17.1-02 (D-06): says that another window of this device changed something, once the maker is here to see it.
// `onChange({ saved, drafts })` is called once for what came within GATHER_MS: `saved` for a Save, an Import or a
// Clear there, `drafts` for a draft written or deleted there. While this page is hidden what came is kept for when it
// is seen again. A page brought back from the cache heard no message, so it is told both. There is no focus listener:
// a file chooser and a print dialog would fire it.
import { useEffect, useRef } from 'react';

const GATHER_MS = 300;

export function useOtherWindow(repository, onChange) {
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    let saved = false;
    let drafts = false;
    let timer = null;

    function tell() {
      timer = null;
      if (document.visibilityState !== 'visible' || !(saved || drafts)) return;
      const change = { saved, drafts };
      saved = false;
      drafts = false;
      onChangeRef.current(change);
    }
    function hear(change) {
      saved ||= change.saved;
      drafts ||= change.drafts;
      if (timer === null) timer = setTimeout(tell, GATHER_MS);
    }
    function handleVisibility() {
      if (timer === null) tell();
    }
    function handlePageShow(event) {
      if (event.persisted) hear({ saved: true, drafts: true });
    }

    const stopStore = repository.subscribeStoreChange?.((event) => {
      if (event?.otherTab === true) hear({ saved: true, drafts: false });
    });
    const stopDrafts = repository.subscribeDraftChange?.((event) => {
      if (event?.otherTab === true) hear({ saved: false, drafts: true });
    });
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pageshow', handlePageShow);
    return () => {
      clearTimeout(timer);
      stopStore?.();
      stopDrafts?.();
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pageshow', handlePageShow);
    };
  }, [repository]);
}
