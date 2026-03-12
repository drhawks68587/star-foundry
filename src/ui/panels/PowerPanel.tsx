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
  SOLAR_PANEL_MW,
  NUCLEAR_REACTOR_COST,
  NUCLEAR_REACTOR_MW,
  FUSION_PLANT_COST,
  FUSION_PLANT_MW,
  ANTIMATTER_ENGINE_COST,
  ANTIMATTER_ENGINE_MW,
} from '@/core/constants';

export function PowerPanel() {
  const power = useGameStore((s) => s.planets[s.activePlanetId].power);
  const tech = useGameStore((s) => s.planets[s.activePlanetId].tech.unlockedNodes);
  const workers = useGameStore((s) => s.planets[s.activePlanetId].mining.workers);
  const smeltingRecipeId = useGameStore((s) => s.planets[s.activePlanetId].smelting.activeRecipeId);
  const fabricationRecipeId = useGameStore((s) => s.planets[s.activePlanetId].fabrication.activeRecipeId);
  const credits = useGameStore((s) => s.planets[s.activePlanetId].credits);
  const buyCoalPlant = useGameStore((s) => s.buyCoalPlant);
  const buyNuclearReactor = useGameStore((s) => s.buyNuclearReactor);
  const buyFusionPlant = useGameStore((s) => s.buyFusionPlant);
  const buyAntimatterEngine = useGameStore((s) => s.buyAntimatterEngine);

  const capacity =
    MANUAL_GENERATOR_POWER +
    (power.coalPlantPurchased ? COAL_PLANT_POWER : 0) +
    (tech.coal_plant_upgrade ? COAL_PLANT_UPGRADE_BONUS : 0) +
    (tech.solar_panel ? SOLAR_PANEL_MW : 0) +
    (power.nuclearReactorPurchased ? NUCLEAR_REACTOR_MW : 0) +
    (power.fusionPlantPurchased ? FUSION_PLANT_MW : 0) +
    (power.antimatterEnginePurchased ? ANTIMATTER_ENGINE_MW : 0);

  const demand =
    workers * POWER_PER_MINER +
    (smeltingRecipeId ? POWER_SMELTING_ACTIVE : 0) +
    (fabricationRecipeId ? POWER_FABRICATION_ACTIVE : 0);
  const surplus = capacity - demand;
  const surplusColor = surplus >= 0 ? 'text-green-400' : 'text-red-400';
  const surplusText = surplus >= 0 ? `+${surplus} surplus` : `${surplus} deficit`;

  return (
    <div className="space-y-4 max-w-2xl">
      <h1 className="text-3xl font-bold tracking-tight text-slate-100">Power Grid</h1>
      <p className="text-sm text-slate-400">Manage energy production and consumption.</p>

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
            ⚠ Power deficit — some departments are paused.
          </p>
        )}
      </Panel>

      <Panel title="Generators">
        <div className="space-y-3">
          {/* Manual Generator */}
          <div className="flex items-center justify-between py-2 border-b border-slate-700">
            <div>
              <div className="text-sm font-medium text-slate-200">Manual Generator</div>
              <div className="text-xs text-slate-500">Always active · No fuel required</div>
            </div>
            <div className="font-mono text-green-400 text-sm font-bold">+{MANUAL_GENERATOR_POWER} MW</div>
          </div>

          {/* Coal Plant */}
          <div className="flex items-center justify-between py-2 border-b border-slate-700">
            <div>
              <div className={`text-sm font-medium ${power.coalPlantPurchased ? 'text-slate-200' : 'text-slate-500'}`}>
                Coal Plant
              </div>
              <div className="text-xs text-slate-500">
                {power.coalPlantPurchased ? 'Active · consumes 1 coal every 3s' : `Costs ${COAL_PLANT_COST}C`}
              </div>
            </div>
            {power.coalPlantPurchased ? (
              <div className="font-mono text-green-400 text-sm font-bold">+{COAL_PLANT_POWER} MW</div>
            ) : (
              <Button onClick={buyCoalPlant} disabled={credits < COAL_PLANT_COST} variant="secondary">
                Build ({COAL_PLANT_COST}C)
              </Button>
            )}
          </div>

          {/* Solar Panel (tech unlock) */}
          {tech.solar_panel && (
            <div className="flex items-center justify-between py-2 border-b border-slate-700">
              <div>
                <div className="text-sm font-medium text-slate-200">Solar Array</div>
                <div className="text-xs text-slate-500">Clean energy · No fuel</div>
              </div>
              <div className="font-mono text-green-400 text-sm font-bold">+{SOLAR_PANEL_MW} MW</div>
            </div>
          )}

          {/* Nuclear Reactor */}
          <div className="flex items-center justify-between py-2 border-b border-slate-700">
            <div>
              <div className={`text-sm font-medium ${power.nuclearReactorPurchased ? 'text-slate-200' : tech.nuclear_reactor ? 'text-slate-400' : 'text-slate-600'}`}>
                Nuclear Reactor
              </div>
              <div className="text-xs text-slate-500">
                {power.nuclearReactorPurchased ? 'Active' : tech.nuclear_reactor ? `${NUCLEAR_REACTOR_COST.toLocaleString()}C` : 'Requires: Nuclear Reactor tech'}
              </div>
            </div>
            {power.nuclearReactorPurchased ? (
              <div className="font-mono text-green-400 text-sm font-bold">+{NUCLEAR_REACTOR_MW} MW</div>
            ) : tech.nuclear_reactor ? (
              <Button onClick={buyNuclearReactor} disabled={credits < NUCLEAR_REACTOR_COST} variant="secondary">
                Build ({NUCLEAR_REACTOR_COST.toLocaleString()}C)
              </Button>
            ) : (
              <span className="text-xs text-slate-600">🔒 Locked</span>
            )}
          </div>

          {/* Fusion Plant */}
          <div className="flex items-center justify-between py-2 border-b border-slate-700">
            <div>
              <div className={`text-sm font-medium ${power.fusionPlantPurchased ? 'text-slate-200' : tech.dyson_sphere ? 'text-slate-400' : 'text-slate-600'}`}>
                Fusion Plant
              </div>
              <div className="text-xs text-slate-500">
                {power.fusionPlantPurchased ? 'Active' : tech.dyson_sphere ? `${FUSION_PLANT_COST.toLocaleString()}C` : 'Requires: Dyson Sphere tech'}
              </div>
            </div>
            {power.fusionPlantPurchased ? (
              <div className="font-mono text-green-400 text-sm font-bold">+{FUSION_PLANT_MW} MW</div>
            ) : tech.dyson_sphere ? (
              <Button onClick={buyFusionPlant} disabled={credits < FUSION_PLANT_COST} variant="secondary">
                Build ({FUSION_PLANT_COST.toLocaleString()}C)
              </Button>
            ) : (
              <span className="text-xs text-slate-600">🔒 Locked</span>
            )}
          </div>

          {/* Antimatter Engine */}
          <div className="flex items-center justify-between py-2">
            <div>
              <div className={`text-sm font-medium ${power.antimatterEnginePurchased ? 'text-slate-200' : tech.endgame_ascension ? 'text-slate-400' : 'text-slate-600'}`}>
                Antimatter Engine
              </div>
              <div className="text-xs text-slate-500">
                {power.antimatterEnginePurchased ? 'Active' : tech.endgame_ascension ? `${ANTIMATTER_ENGINE_COST.toLocaleString()}C` : 'Requires: Ascension Protocol tech'}
              </div>
            </div>
            {power.antimatterEnginePurchased ? (
              <div className="font-mono text-green-400 text-sm font-bold">+{ANTIMATTER_ENGINE_MW} MW</div>
            ) : tech.endgame_ascension ? (
              <Button onClick={buyAntimatterEngine} disabled={credits < ANTIMATTER_ENGINE_COST} variant="secondary">
                Build ({ANTIMATTER_ENGINE_COST.toLocaleString()}C)
              </Button>
            ) : (
              <span className="text-xs text-slate-600">🔒 Locked</span>
            )}
          </div>
        </div>
      </Panel>

      <Panel title="Consumers">
        <div className="space-y-1 text-sm">
          {workers > 0 && (
            <div className="flex justify-between py-1">
              <span className="text-slate-400">Mining ({workers} worker{workers > 1 ? 's' : ''})</span>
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
