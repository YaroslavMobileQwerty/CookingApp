import { useCallback, useEffect, useRef, useState } from 'react';

import { COLLAPSE_AFTER_ACK_MS } from '~/domain/cooking/constants';
import { ringingTimers } from '~/domain/cooking/selectors';
import { track } from '~/shared/services/analytics';
import { useCookingSessionStore } from '~/shared/store/cookingSession';

type ToggleSource = 'tap' | 'scroll' | 'timer_started' | 'timer_rang' | 'auto';

// F2 · Блок таймерів: collapsed most of the time; expands when a timer starts, rings or is
// tapped; collapses on a manual scroll, after the auto-advance and 1400 ms after the last
// ringing timer is acknowledged.
export const useTimersBlock = (initiallyExpanded: boolean) => {
  const [isExpanded, setIsExpanded] = useState(initiallyExpanded);
  const expandedRef = useRef(initiallyExpanded);
  const collapseTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  const set = useCallback((expanded: boolean, source: ToggleSource) => {
    if (collapseTimeout.current) clearTimeout(collapseTimeout.current);
    collapseTimeout.current = null;
    if (expandedRef.current === expanded) return;
    expandedRef.current = expanded;
    setIsExpanded(expanded);
    track('timers_block_toggled', { expanded, source });
  }, []);

  const expand = useCallback((source: ToggleSource) => set(true, source), [set]);
  const collapse = useCallback((source: ToggleSource) => set(false, source), [set]);
  const toggle = useCallback(() => set(!expandedRef.current, 'tap'), [set]);

  // After an acknowledgement: collapse unless something else still rings.
  const collapseAfterAck = useCallback(() => {
    if (collapseTimeout.current) clearTimeout(collapseTimeout.current);
    collapseTimeout.current = setTimeout(() => {
      collapseTimeout.current = null;
      const { session } = useCookingSessionStore.getState();
      if (session && ringingTimers(session, Date.now()).length === 0) set(false, 'auto');
    }, COLLAPSE_AFTER_ACK_MS);
  }, [set]);

  // F4 · a timer rang: the block opens by itself.
  useEffect(
    () =>
      useCookingSessionStore.subscribe((state, previous) => {
        if (state.rang.length > previous.rang.length) set(true, 'timer_rang');
      }),
    [set],
  );

  useEffect(
    () => () => {
      if (collapseTimeout.current) clearTimeout(collapseTimeout.current);
    },
    [],
  );

  return { isExpanded, expand, collapse, toggle, collapseAfterAck };
};
