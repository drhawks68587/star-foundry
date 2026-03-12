import React, { useEffect } from 'react';
import { Layout } from './Layout';
import { useGameLoop } from '@/store/use-game-loop';
import { useGameStore } from '@/store/game-store';

function LoadingScreen() {
  return (
    <div className="flex items-center justify-center h-screen bg-[#0B0F19]">
      <div className="text-center">
        <div className="w-8 h-8 border-2 border-slate-700 border-t-blue-500 rounded-full animate-spin mx-auto mb-3" />
        <div className="text-sm text-slate-500 font-mono tracking-widest">INITIALIZING COLONY...</div>
      </div>
    </div>
  );
}

export function App() {
  useEffect(() => { document.documentElement.classList.add('dark'); }, []);
  useGameLoop();
  const loaded = useGameStore((s) => s.ui.loaded);
  if (!loaded) return <LoadingScreen />;
  return <Layout />;
}
