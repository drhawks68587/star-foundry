import React, { useState } from 'react';
import { useGameStore } from '@/store/game-store';
import { Panel } from '@/ui/shared/Panel';
import { Button } from '@/ui/shared/Button';
import { TECH_TREE } from '@/data/tech-tree';
import type { ResourceId, TechNodeId } from '@/types/game-state';

const RESOURCES: { id: ResourceId; label: string }[] = [
  { id: 'iron_ore', label: 'Iron Ore' },
  { id: 'coal', label: 'Coal' },
  { id: 'iron_ingot', label: 'Iron Ingot' },
  { id: 'iron_gear', label: 'Iron Gear' },
  { id: 'copper_ore', label: 'Copper Ore' },
  { id: 'copper_ingot', label: 'Copper Ingot' },
  { id: 'steel_ingot', label: 'Steel Ingot' },
  { id: 'circuit', label: 'Circuit' },
  { id: 'steel_plate', label: 'Steel Plate' },
  { id: 'automation_unit', label: 'Automation Unit' },
];

const GRANT_AMOUNTS = [10, 100, 1000, 10000];

export function DevPanel() {
  const planet = useGameStore((s) => s.planets[s.activePlanetId]);
  const devGrantResource = useGameStore((s) => s.devGrantResource);
  const devGrantCredits = useGameStore((s) => s.devGrantCredits);
  const devGrantRP = useGameStore((s) => s.devGrantRP);
  const devUnlockAllTech = useGameStore((s) => s.devUnlockAllTech);
  const devSetTickSpeed = useGameStore((s) => s.devSetTickSpeed);
  const devSetPopulation = useGameStore((s) => s.devSetPopulation);
  const devUnlockTech = useGameStore((s) => s.devUnlockTech);

  const [tickSpeed, setTickSpeed] = useState(1);

  if (!planet) return null;

  return (
    <div className="space-y-4">
      <Panel title="Dev Testing Panel">
        <div className="text-xs text-yellow-400 bg-yellow-950 border border-yellow-800 rounded px-3 py-2 mb-4">
          Development tools only. All changes are applied immediately to the active planet.
        </div>

        {/* Credits */}
        <div className="mb-4">
          <div className="text-xs text-slate-500 uppercase tracking-wider mb-2">Credits ({planet.credits.toLocaleString()} C)</div>
          <div className="flex gap-2 flex-wrap">
            {GRANT_AMOUNTS.map((amt) => (
              <Button key={amt} variant="secondary" className="text-xs" onClick={() => devGrantCredits(amt)}>
                +{amt.toLocaleString()} C
              </Button>
            ))}
          </div>
        </div>

        {/* Research Points */}
        <div className="mb-4">
          <div className="text-xs text-slate-500 uppercase tracking-wider mb-2">Research Points ({planet.tech.researchPoints.toFixed(1)} RP)</div>
          <div className="flex gap-2 flex-wrap">
            {GRANT_AMOUNTS.map((amt) => (
              <Button key={amt} variant="secondary" className="text-xs" onClick={() => devGrantRP(amt)}>
                +{amt.toLocaleString()} RP
              </Button>
            ))}
          </div>
        </div>

        {/* Resources */}
        <div className="mb-4">
          <div className="text-xs text-slate-500 uppercase tracking-wider mb-2">Resources</div>
          <div className="space-y-1.5">
            {RESOURCES.map((r) => (
              <div key={r.id} className="flex items-center gap-2">
                <span className="text-xs text-slate-400 w-28 truncate">{r.label}</span>
                <span className="text-xs text-slate-500 w-12 text-right">{planet.inventory[r.id] ?? 0}</span>
                {[10, 100].map((amt) => (
                  <Button key={amt} variant="secondary" className="text-xs px-2 py-1" onClick={() => devGrantResource(r.id, amt)}>
                    +{amt}
                  </Button>
                ))}
              </div>
            ))}
          </div>
        </div>
      </Panel>

      <Panel title="Tech Tree">
        <div className="flex gap-2 mb-3">
          <Button variant="accent" className="text-xs" onClick={devUnlockAllTech}>
            Unlock All Tech
          </Button>
        </div>
        <div className="space-y-1 max-h-60 overflow-y-auto">
          {TECH_TREE.map((node) => {
            const unlocked = !!planet.tech.unlockedNodes[node.id];
            return (
              <div key={node.id} className="flex items-center gap-2">
                <span className={`text-xs w-4 ${unlocked ? 'text-green-400' : 'text-slate-600'}`}>
                  {unlocked ? 'Y' : '-'}
                </span>
                <button
                  onClick={() => !unlocked && devUnlockTech(node.id)}
                  disabled={unlocked}
                  className={`text-xs text-left flex-1 px-2 py-1 rounded transition-colors ${
                    unlocked
                      ? 'text-slate-500 cursor-default'
                      : 'text-slate-300 hover:bg-slate-700 cursor-pointer'
                  }`}
                >
                  [{node.era}] {node.name} ({node.cost} RP)
                </button>
              </div>
            );
          })}
        </div>
      </Panel>

      <Panel title="Colony & Tick Speed">
        <div className="mb-4">
          <div className="text-xs text-slate-500 uppercase tracking-wider mb-2">
            Population ({planet.colony.population}/{planet.colony.maxPopulation})
          </div>
          <div className="flex gap-2">
            {[5, 10, 20].map((amt) => (
              <Button key={amt} variant="secondary" className="text-xs" onClick={() => devSetPopulation(planet.colony.population + amt)}>
                +{amt} Pop
              </Button>
            ))}
          </div>
        </div>

        <div>
          <div className="text-xs text-slate-500 uppercase tracking-wider mb-2">
            Tick Speed ({tickSpeed}x)
          </div>
          <div className="flex gap-2">
            {[1, 2, 5, 10, 20].map((speed) => (
              <Button
                key={speed}
                variant={tickSpeed === speed ? 'primary' : 'secondary'}
                className="text-xs"
                onClick={() => { setTickSpeed(speed); devSetTickSpeed(speed); }}
              >
                {speed}x
              </Button>
            ))}
          </div>
        </div>
      </Panel>
    </div>
  );
}
