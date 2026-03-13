import { useEffect, useRef } from 'react';
import { useGameStore } from './game-store';
import { TICK_MS, AUTO_SAVE_MS } from '@/core/constants';

/** Starts the game loop: load → tick every 1s → auto-save every 30s */
export function useGameLoop() {
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const saveRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const initRef = useRef(false);

  useEffect(() => {
    if (initRef.current) return; // React Strict Mode guard
    initRef.current = true;

    useGameStore.getState().load();

    tickRef.current = setInterval(() => {
      const s = useGameStore.getState();
      const mult = (s as any)._devTickMultiplier ?? 1;
      for (let i = 0; i < mult; i++) s.tickOnce();
    }, TICK_MS);
    saveRef.current = setInterval(() => useGameStore.getState().save(), AUTO_SAVE_MS);

    const handleUnload = () => useGameStore.getState().save();
    window.addEventListener('beforeunload', handleUnload);

    return () => {
      initRef.current = false;
      window.removeEventListener('beforeunload', handleUnload);
      useGameStore.getState().save();
      if (tickRef.current) clearInterval(tickRef.current);
      if (saveRef.current) clearInterval(saveRef.current);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
}
