import React from 'react';
import { useGameStore } from '@/store/game-store';
import { Panel } from '@/ui/shared/Panel';
import { Button } from '@/ui/shared/Button';
import { BigNumberDisplay } from '@/ui/shared/BigNumberDisplay';
import { GameIcon } from '@/ui/shared';
import { RESOURCES } from '@/data/resources';
import type { ResourceId } from '@/types/game-state';

const ALL_RESOURCES: ResourceId[] = ['iron_ore', 'coal', 'iron_ingot', 'iron_gear'];

export function InventoryPanel() {
  const inventory = useGameStore((s) => s.planets[s.activePlanetId].inventory);
  const credits = useGameStore((s) => s.planets[s.activePlanetId].credits);
  const sell = useGameStore((s) => s.sellResource);

  return (
    <div className="space-y-4 max-w-2xl">
      <h1 className="text-3xl font-bold tracking-tight text-slate-100">Inventory</h1>
      <p className="text-sm text-slate-400">Current resource stockpile on Kepler Prime.</p>

      <Panel title="Credits">
        <div className="flex items-center gap-2">
          <BigNumberDisplay value={credits} className="text-2xl text-yellow-400" />
          <span className="text-slate-400">C</span>
        </div>
      </Panel>

      <Panel title="Resources">
        <div className="space-y-1">
          {ALL_RESOURCES.map((id) => {
            const def = RESOURCES[id];
            const qty = inventory[id] ?? 0;
            return (
              <div
                key={id}
                className="flex items-center justify-between py-2 border-b border-slate-700 last:border-0"
              >
                <div className="flex items-center gap-3">
                  <GameIcon category="resources" id={id} size="sm" />
                  <span className={`text-sm font-medium w-28 ${def.color}`}>{def.name}</span>
                  <BigNumberDisplay value={qty} />
                </div>
                <div className="flex items-center gap-3">
                  {def.sellPrice > 0 && (
                    <span className="text-xs text-slate-600 font-mono">{def.sellPrice}C ea</span>
                  )}
                  {qty > 0 && def.sellPrice > 0 && (
                    <div className="flex gap-2">
                      <Button onClick={() => sell(id, 1)} variant="secondary" className="text-xs py-1 px-2">
                        Sell 1
                      </Button>
                      <Button onClick={() => sell(id, qty)} variant="secondary" className="text-xs py-1 px-2">
                        Sell All
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </Panel>
    </div>
  );
}
