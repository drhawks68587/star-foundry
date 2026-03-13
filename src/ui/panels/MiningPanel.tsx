import React from 'react';
import { useGameStore } from '@/store/game-store';
import { Panel } from '@/ui/shared/Panel';
import { Button } from '@/ui/shared/Button';
import { BigNumberDisplay } from '@/ui/shared/BigNumberDisplay';
import { GameIcon } from '@/ui/shared';
import { RESOURCES } from '@/data/resources';
import { FIRST_MINER_COST, CLICK_MINE_AMOUNT } from '@/core/constants';

const MINING_RESOURCES = ['iron_ore', 'coal'] as const;

export function MiningPanel() {
  const mining = useGameStore((s) => s.planets[s.activePlanetId].mining);
  const inventory = useGameStore((s) => s.planets[s.activePlanetId].inventory);
  const credits = useGameStore((s) => s.planets[s.activePlanetId].credits);
  const clickMine = useGameStore((s) => s.clickMine);
  const buyMiner = useGameStore((s) => s.buyMiner);
  const sell = useGameStore((s) => s.sellResource);

  const canBuyMiner = credits >= FIRST_MINER_COST && mining.workers < mining.maxWorkers;

  return (
    <div className="space-y-4 max-w-2xl">
      <h1 className="text-3xl font-bold tracking-tight text-slate-100">Mining Operations</h1>
      <p className="text-sm text-slate-400">Extract raw materials from Kepler Prime's crust.</p>

      <Panel title="Manual Extraction">
        <div className="flex items-center gap-4">
          <Button data-testid="click-mine-btn" onClick={clickMine} variant="primary" className="text-base px-8 py-3">
            ⛏ Mine
          </Button>
          <span className="text-xs text-slate-500">+{CLICK_MINE_AMOUNT} Iron Ore per click</span>
        </div>
      </Panel>

      <Panel title="Workforce">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm text-slate-300">
              Miners:{' '}
              <span className="font-mono font-bold text-blue-400">
                {mining.workers}/{mining.maxWorkers}
              </span>
            </div>
            {mining.workers > 0 && (
              <div className="text-xs text-slate-500 mt-0.5">
                +{mining.workers} iron ore/sec · coal every 3s
              </div>
            )}
          </div>
          {mining.workers < mining.maxWorkers ? (
            <Button onClick={buyMiner} disabled={!canBuyMiner} variant="secondary">
              Hire Miner ({FIRST_MINER_COST}C)
            </Button>
          ) : (
            <span className="text-xs text-slate-500">Full capacity</span>
          )}
        </div>
      </Panel>

      <Panel title="Stockpile">
        <div className="space-y-1">
          {MINING_RESOURCES.map((id) => {
            const def = RESOURCES[id];
            const qty = inventory[id] ?? 0;
            return (
              <div key={id} className="flex items-center justify-between py-2 border-b border-slate-700 last:border-0">
                <div className="flex items-center gap-3">
                  <GameIcon category="resources" id={id} size="xs" />
                  <span className={`text-sm font-medium ${def.color}`}>{def.name}</span>
                  <BigNumberDisplay value={qty} />
                </div>
                {qty > 0 && def.sellPrice > 0 && (
                  <div className="flex gap-2">
                    <Button onClick={() => sell(id, 1)} variant="secondary" className="text-xs py-1 px-2">
                      Sell 1 ({def.sellPrice}C)
                    </Button>
                    <Button onClick={() => sell(id, qty)} variant="secondary" className="text-xs py-1 px-2">
                      Sell All
                    </Button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </Panel>
    </div>
  );
}
