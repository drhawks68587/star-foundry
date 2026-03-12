import React from 'react';
import { useGameStore } from '@/store/game-store';
import { Panel } from '@/ui/shared/Panel';
import { Button } from '@/ui/shared/Button';
import {
  COAL_PLANT_COST,
  MANUAL_GENERATOR_POWER,
  COAL_PLANT_POWER,
  COAL_PLANT_UPGRADE_BONUS,
  POWER_PER_MINER,
  POWER_SMELTING_ACTIVE,
  POWER_FABRICATION_ACTIVE,
} from '@/core/constants';

export function PowerPanel() {
  const power = useGameStore((s) => s.planets[s.activePlanetId].power);
  const coalPlantUpgrade = useGameStore(
    (s) => !!s.planets[s.activePlanetId].tech.unlockedNodes.coal_plant_upgrade
  );
  const workers = useGameStore((s) => s.planets[s.activePlanetId].mining.workers);
  const smeltingRecipeId = useGameStore((s) => s.planets[s.activePlanetId].smelting.activeRecipeId);
  const fabricationRecipeId = useGameStore(
    (s) => s.planets[s.activePlanetId].fabrication.activeRecipeId
  );
  const credits = useGameStore((s) => s.planets[s.activePlanetId].credits);
  const buyCoalPlant = useGameStore((s) => s.buyCoalPlant);

  const capacity =
    MANUAL_GENERATOR_POWER +
    (power.coalPlantPurchased ? COAL_PLANT_POWER : 0) +
    (coalPlantUpgrade ? COAL_PLANT_UPGRADE_BONUS : 0);
  const demand =
    workers * POWER_PER_MINER +
    (smeltingRecipeId ? POWER_SMELTING_ACTIVE : 0) +
    (fabricationRecipeId ? POWER_FABRICATION_ACTIVE : 0);
  const surplus = capacity - demand;
  const surplusColor = surplus >= 0 ? 'text-green-400' : 'text-red-400';
  const surplusText = surplus >= 0 ? `+${surplus} surplus` : `${surplus} deficit`;
  const canBuy = !power.coalPlantPurchased && credits >= COAL_PLANT_COST;

  return (
    <div className="space-y-4 max-w-2xl">
      <h1 className="text-3xl font-bold tracking-tight text-slate-100">Power Grid</h1>
      <p className="text-sm text-slate-400">Manage energy production and consumption on Kepler Prime.</p>

      <Panel title="Power Status">
        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <div className="text-xs text-slate-500 mb-1">Capacity</div>
            <div className="font-mono font-bold text-blue-400 text-lg">{capacity} MW</div>
          </div>
          <div>
            <div className="text-xs text-slate-500 mb-1">Demand</div>
            <div className="font-mono font-bold text-orange-400 text-lg">{demand} MW</div>
          </div>
          <div>
            <div className="text-xs text-slate-500 mb-1">Balance</div>
            <div className={`font-mono font-bold text-lg ${surplusColor}`}>{surplusText}</div>
          </div>
        </div>
        {surplus < 0 && (
          <p className="text-xs text-red-400 mt-3">
            ⚠ Power deficit — some departments are paused. Build a Coal Plant to restore operations.
          </p>
        )}
      </Panel>

      <Panel title="Generators">
        <div className="space-y-3">
          <div className="flex items-center justify-between py-2 border-b border-slate-700">
            <div>
              <div className="text-sm font-medium text-slate-200">Manual Generator</div>
              <div className="text-xs text-slate-500">Always active · No fuel required</div>
            </div>
            <div className="font-mono text-green-400 text-sm font-bold">+{MANUAL_GENERATOR_POWER} MW</div>
          </div>
          <div className="flex items-center justify-between py-2">
            <div>
              <div className={`text-sm font-medium ${power.coalPlantPurchased ? 'text-slate-200' : 'text-slate-500'}`}>
                Coal Plant
              </div>
              <div className="text-xs text-slate-500">
                {power.coalPlantPurchased
                  ? 'Active · consumes 1 coal every 3s'
                  : `Costs ${COAL_PLANT_COST}C to construct`}
              </div>
            </div>
            {power.coalPlantPurchased ? (
              <div className="font-mono text-green-400 text-sm font-bold">+{COAL_PLANT_POWER} MW</div>
            ) : (
              <Button onClick={buyCoalPlant} disabled={!canBuy} variant="secondary">
                Build ({COAL_PLANT_COST}C)
              </Button>
            )}
          </div>
        </div>
      </Panel>

      <Panel title="Consumers">
        <div className="space-y-1 text-sm">
          {workers > 0 && (
            <div className="flex justify-between py-1">
              <span className="text-slate-400">
                Mining ({workers} worker{workers > 1 ? 's' : ''})
              </span>
              <span className="font-mono text-orange-400">-{workers * POWER_PER_MINER} MW</span>
            </div>
          )}
          {smeltingRecipeId && (
            <div className="flex justify-between py-1">
              <span className="text-slate-400">Smelting</span>
              <span className="font-mono text-orange-400">-{POWER_SMELTING_ACTIVE} MW</span>
            </div>
          )}
          {fabricationRecipeId && (
            <div className="flex justify-between py-1">
              <span className="text-slate-400">Fabrication</span>
              <span className="font-mono text-orange-400">-{POWER_FABRICATION_ACTIVE} MW</span>
            </div>
          )}
          {demand === 0 && <div className="text-slate-600 text-xs">No active consumers.</div>}
        </div>
      </Panel>
    </div>
  );
}
