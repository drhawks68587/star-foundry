import React from 'react';
import { useGameStore } from '@/store/game-store';
import { PLANET_TYPES } from '@/data/planets';
import { Panel } from '@/ui/shared/Panel';
import { Button } from '@/ui/shared/Button';

export function PlanetPanel() {
  const activePlanetId = useGameStore((s) => s.activePlanetId);
  const colonizedPlanetIds = useGameStore((s) => s.colonizedPlanetIds);
  const planets = useGameStore((s) => s.planets);
  const activePlanet = planets[activePlanetId];
  const colonizePlanet = useGameStore((s) => s.colonizePlanet);
  const switchPlanet = useGameStore((s) => s.switchPlanet);

  return (
    <Panel title="🪐 Planets">
      <div className="space-y-4">
        {/* Planet switcher */}
        <div>
          <div className="text-xs text-slate-500 uppercase tracking-wider mb-2">Your Colonies</div>
          <div className="space-y-1">
            {colonizedPlanetIds.map((id) => {
              const p = planets[id];
              if (!p) return null;
              return (
                <button
                  key={id}
                  onClick={() => switchPlanet(id)}
                  className={`w-full text-left px-3 py-2 rounded border text-sm transition-colors ${
                    id === activePlanetId
                      ? 'bg-sky-950 border-sky-500 text-sky-200'
                      : 'border-slate-600 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  <div className="font-medium">{p.name}</div>
                  <div className="text-xs text-slate-500">
                    {p.typeId.replace(/_/g, ' ')} — {Math.floor(p.credits).toLocaleString()}C
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Colonize new planet */}
        <div>
          <div className="text-xs text-slate-500 uppercase tracking-wider mb-2">Colonize New World</div>
          <div className="space-y-2">
            {PLANET_TYPES.filter((t) => t.id !== 'rocky').map((typeDef) => {
              const canAfford = activePlanet.credits >= typeDef.colonizeCost;
              const techMet =
                !typeDef.requiredTechNode ||
                !!activePlanet.tech.unlockedNodes[typeDef.requiredTechNode];
              const canColonize = canAfford && techMet;
              return (
                <div
                  key={typeDef.id}
                  className={`border rounded p-3 ${canColonize ? 'border-slate-600' : 'border-slate-700 opacity-60'}`}
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="text-sm font-medium text-slate-200">{typeDef.name}</div>
                      <div className="text-xs text-slate-500 mt-0.5">{typeDef.description}</div>
                    </div>
                    <Button
                      onClick={() => colonizePlanet(typeDef.id)}
                      disabled={!canColonize}
                      className="ml-2 shrink-0"
                    >
                      {typeDef.colonizeCost.toLocaleString()}C
                    </Button>
                  </div>
                  {!techMet && (
                    <div className="text-xs text-slate-600 mt-1">
                      Requires: {typeDef.requiredTechNode?.replace(/_/g, ' ')}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </Panel>
  );
}
