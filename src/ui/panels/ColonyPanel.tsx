import React from 'react';
import { useGameStore } from '@/store/game-store';
import { Panel } from '@/ui/shared/Panel';
import { ProgressBar } from '@/ui/shared/ProgressBar';
import { COLONY_GROWTH_TICKS } from '@/core/constants';

/** Panel for managing population growth and workforce assignments. */
export function ColonyPanel() {
  const colony = useGameStore((s) => s.planets[s.activePlanetId].colony);
  const miningWorkers = useGameStore((s) => s.planets[s.activePlanetId].mining.workers);

  const totalAssigned = miningWorkers;
  const available = colony.population - totalAssigned;
  const growthProgress = colony.growthTickCount / COLONY_GROWTH_TICKS;
  const atCapacity = colony.population >= colony.maxPopulation;

  return (
    <div className="space-y-4 max-w-2xl">
      <h1 className="text-3xl font-bold tracking-tight text-slate-100">Colony Management</h1>
      <p className="text-sm text-slate-400">Manage your workforce and population growth.</p>

      <div className="grid grid-cols-2 gap-3">
        <Panel>
          <div className="text-xs text-slate-500 mb-1">Population</div>
          <div className="text-3xl font-bold text-green-400 font-mono">{colony.population}</div>
          <div className="text-xs text-slate-600 mt-0.5">/ {colony.maxPopulation} max</div>
        </Panel>
        <Panel>
          <div className="text-xs text-slate-500 mb-1">Available Workers</div>
          <div className={`text-3xl font-bold font-mono ${available > 0 ? 'text-slate-200' : 'text-slate-500'}`}>
            {available}
          </div>
          <div className="text-xs text-slate-600 mt-0.5">{totalAssigned} assigned</div>
        </Panel>
      </div>

      {!atCapacity && (
        <Panel title="Population Growth">
          <ProgressBar value={growthProgress} color="bg-green-500" />
          <div className="text-xs text-slate-500 mt-1">
            Next worker in {COLONY_GROWTH_TICKS - colony.growthTickCount}s
          </div>
        </Panel>
      )}

      {atCapacity && (
        <Panel>
          <div className="text-sm text-slate-400 text-center py-2">
            Colony at capacity. Research <span className="text-purple-400">Colony Expansion</span> to house more workers.
          </div>
        </Panel>
      )}

      <Panel title="Workforce Assignment">
        <div className="space-y-2">
          <div className="flex justify-between items-center text-sm">
            <span className="text-slate-400">Mining</span>
            <span className="font-mono text-blue-400">{miningWorkers} workers</span>
          </div>
        </div>
      </Panel>
    </div>
  );
}
