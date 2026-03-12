import React from 'react';
import { useGameStore } from '@/store/game-store';
import { Button } from './Button';

function formatDuration(ticks: number): string {
  const seconds = ticks;
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
}

export function OfflineModal() {
  const offlineGains = useGameStore((s) => s.ui.offlineGains);
  const planets = useGameStore((s) => s.planets);
  const dismiss = useGameStore((s) => s.dismissOfflineModal);

  if (!offlineGains) return null;

  const planetEntries = offlineGains.byPlanet
    ? Object.entries(offlineGains.byPlanet).filter(([, v]) => v > 0)
    : [];
  const showBreakdown = planetEntries.length > 1;

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
      <div className="bg-slate-800 border border-slate-600 rounded-lg p-6 max-w-sm w-full mx-4 shadow-2xl">
        <div className="text-center mb-4">
          <div className="text-2xl mb-2">🌙</div>
          <h2 className="text-lg font-bold text-slate-100">Welcome Back</h2>
          <p className="text-sm text-slate-400 mt-1">Operations continued while you were away.</p>
        </div>

        <div className="space-y-3 mb-5">
          <div className="flex justify-between items-center py-2 border-b border-slate-700">
            <span className="text-sm text-slate-400">Time away</span>
            <span className="font-mono text-slate-200">{formatDuration(offlineGains.ticks)}</span>
          </div>
          <div className="flex justify-between items-center py-2 border-b border-slate-700">
            <span className="text-sm text-slate-400">Credits earned</span>
            <span className="font-mono text-yellow-400 font-bold">
              +{offlineGains.creditsGained.toLocaleString()}C
            </span>
          </div>

          {showBreakdown && (
            <div className="space-y-1">
              <div className="text-xs text-slate-500 uppercase tracking-wider mb-1">By Colony</div>
              {planetEntries.map(([planetId, credits]) => (
                <div key={planetId} className="flex justify-between items-center py-0.5">
                  <span className="text-xs text-slate-400">
                    {planets[planetId]?.name ?? planetId}
                  </span>
                  <span className="font-mono text-xs text-yellow-500">
                    +{credits.toLocaleString()}C
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <Button onClick={dismiss} variant="primary" className="w-full">
          Continue Operations
        </Button>
      </div>
    </div>
  );
}
