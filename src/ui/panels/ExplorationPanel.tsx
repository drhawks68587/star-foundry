import React from 'react';
import { useGameStore } from '@/store/game-store';
import { Panel } from '@/ui/shared/Panel';
import { canStartExpedition } from '@/core/departments/exploration';
import { EXPEDITION_COST, EXPEDITION_DURATION_TICKS } from '@/core/constants';

export function ExplorationPanel() {
  const planet = useGameStore((s) => s.planets[s.activePlanetId]);
  const startExpedition = useGameStore((s) => s.startExpedition);

  const { expeditionActive, expeditionTickCount, expeditionsCompleted, discoveries } = planet.exploration;
  const canStart = canStartExpedition(planet);
  const ticksRemaining = EXPEDITION_DURATION_TICKS - expeditionTickCount;

  const discoveryLabel: Record<string, string> = {
    resources: '+30 Iron Ore',
    research_points: '+25 Research Points',
    credits: '+100 Credits',
  };

  return (
    <div className="space-y-4 max-w-2xl">
      <h1 className="text-3xl font-bold tracking-tight text-slate-100">Exploration</h1>
      <p className="text-sm text-slate-400">Send expeditions to discover new resources.</p>

      <div className="grid grid-cols-2 gap-3">
        <Panel>
          <div className="text-xs text-slate-500 mb-1">Expeditions</div>
          <div className="text-3xl font-bold text-sky-400 font-mono">{expeditionsCompleted}</div>
          <div className="text-xs text-slate-600 mt-0.5">completed</div>
        </Panel>
        <Panel>
          <div className="text-xs text-slate-500 mb-1">Status</div>
          <div className={`text-xl font-bold font-mono ${expeditionActive ? 'text-yellow-400' : 'text-slate-400'}`}>
            {expeditionActive ? `${ticksRemaining}s left` : 'Idle'}
          </div>
          <div className="text-xs text-slate-600 mt-0.5">
            {expeditionActive ? 'expedition in progress' : `cost: ${EXPEDITION_COST}C`}
          </div>
        </Panel>
      </div>

      <Panel title="Expedition">
        <div className="flex justify-between items-center">
          <div>
            <div className="text-sm text-slate-300">
              {expeditionActive ? `Returns in ${ticksRemaining} ticks` : 'Ready to launch'}
            </div>
            <div className="text-xs text-slate-500 mt-0.5">
              Takes {EXPEDITION_DURATION_TICKS} ticks — grants resources, RP, or credits
            </div>
          </div>
          <button
            onClick={startExpedition}
            disabled={!canStart}
            className={`px-3 py-1.5 rounded text-sm font-medium transition-colors ${canStart ? 'bg-sky-700 hover:bg-sky-600 text-white' : 'bg-slate-700 text-slate-500 cursor-not-allowed'}`}
          >
            {expeditionActive ? 'In Progress' : `Launch (${EXPEDITION_COST}C)`}
          </button>
        </div>
      </Panel>

      <Panel title="Discovery Log">
        {discoveries.length === 0 ? (
          <div className="text-sm text-slate-500 text-center py-2">No discoveries yet.</div>
        ) : (
          <div className="space-y-2">
            {discoveries.map((d, i) => (
              <div key={i} className="flex justify-between items-center text-sm">
                <span className="text-slate-400 capitalize">{d.type.replace(/_/g, ' ')}</span>
                <span className="font-mono text-sky-300">{discoveryLabel[d.type] ?? `+${d.amount}`}</span>
              </div>
            ))}
          </div>
        )}
      </Panel>
    </div>
  );
}
