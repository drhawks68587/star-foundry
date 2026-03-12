import React from 'react';
import { useGameStore } from '@/store/game-store';
import { Panel } from '@/ui/shared/Panel';
import type { GameMode } from '@/types/game-state';

const MODES: { id: GameMode; label: string; description: string }[] = [
  { id: 'standard', label: 'Standard', description: 'Full experience. Balanced pacing.' },
  { id: 'peaceful', label: 'Peaceful', description: 'Pure factory optimization. No alien threats.' },
  { id: 'sandbox', label: 'Sandbox', description: 'Extra +100C per tick. Great for testing.' },
];

export function SettingsPanel() {
  const mode = useGameStore((s) => s.settings.mode);
  const setGameMode = useGameStore((s) => s.setGameMode);

  return (
    <Panel title="⚙ Settings">
      <div className="space-y-4">
        <div>
          <div className="text-xs text-slate-500 uppercase tracking-wider mb-2">Game Mode</div>
          <div className="space-y-2">
            {MODES.map((m) => (
              <button
                key={m.id}
                onClick={() => setGameMode(m.id)}
                className={`w-full text-left px-3 py-2 rounded border text-sm transition-colors ${
                  mode === m.id
                    ? 'bg-slate-600 border-slate-400 text-slate-100'
                    : 'border-slate-700 text-slate-400 hover:bg-slate-700'
                }`}
              >
                <div className="font-medium">{m.label}</div>
                <div className="text-xs text-slate-500 mt-0.5">{m.description}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="border-t border-slate-700 pt-3">
          <div className="text-xs text-slate-500 uppercase tracking-wider mb-2">Save</div>
          <div className="text-xs text-slate-600">Auto-saves every 30s.</div>
        </div>
      </div>
    </Panel>
  );
}
