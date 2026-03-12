import React, { useRef, useState } from 'react';
import { useGameStore } from '@/store/game-store';
import { Panel } from '@/ui/shared/Panel';
import { Button } from '@/ui/shared/Button';
import type { GameMode } from '@/types/game-state';

const MODES: { id: GameMode; label: string; description: string }[] = [
  { id: 'standard', label: 'Standard', description: 'Full experience. Balanced pacing.' },
  { id: 'peaceful', label: 'Peaceful', description: 'Pure factory optimization. No alien threats.' },
  { id: 'sandbox', label: 'Sandbox', description: 'Extra +100C per tick. Great for testing.' },
];

export function SettingsPanel() {
  const mode = useGameStore((s) => s.settings.mode);
  const setGameMode = useGameStore((s) => s.setGameMode);
  const exportSave = useGameStore((s) => s.exportSave);
  const importSave = useGameStore((s) => s.importSave);
  const hardReset = useGameStore((s) => s.hardReset);

  const fileRef = useRef<HTMLInputElement>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);

  function handleExport() {
    const json = exportSave();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `star-foundry-save-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const json = ev.target?.result as string;
      const ok = importSave(json);
      setImportError(ok ? null : 'Invalid save file.');
    };
    reader.readAsText(file);
  }

  function handleReset() {
    if (!confirmReset) { setConfirmReset(true); return; }
    hardReset();
    setConfirmReset(false);
  }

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
          <div className="text-xs text-slate-500 uppercase tracking-wider mb-2">Save Management</div>
          <div className="space-y-2">
            <div className="text-xs text-slate-600">Auto-saves every 30s.</div>
            <Button onClick={handleExport} variant="secondary" className="w-full text-sm">
              📥 Export Save (JSON)
            </Button>
            <div>
              <input ref={fileRef} type="file" accept=".json" onChange={handleImport} className="hidden" />
              <Button onClick={() => fileRef.current?.click()} variant="secondary" className="w-full text-sm">
                📤 Import Save (JSON)
              </Button>
              {importError && <div className="text-xs text-red-400 mt-1">{importError}</div>}
            </div>
          </div>
        </div>

        <div className="border-t border-slate-700 pt-3">
          <div className="text-xs text-slate-500 uppercase tracking-wider mb-2">Danger Zone</div>
          {confirmReset ? (
            <div className="space-y-2">
              <div className="text-sm text-red-400">Are you sure? This will erase ALL progress.</div>
              <div className="flex gap-2">
                <Button onClick={handleReset} className="flex-1 text-sm bg-red-700 hover:bg-red-600 border-red-600">
                  Yes, Reset Everything
                </Button>
                <Button onClick={() => setConfirmReset(false)} variant="secondary" className="flex-1 text-sm">
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <Button onClick={handleReset} variant="secondary" className="w-full text-sm text-red-400 border-red-800 hover:bg-red-950">
              🗑 Hard Reset
            </Button>
          )}
        </div>
      </div>
    </Panel>
  );
}
