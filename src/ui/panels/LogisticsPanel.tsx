import React from 'react';
import { useGameStore } from '@/store/game-store';
import { Panel } from '@/ui/shared/Panel';
import { getStorageCapacity, getConveyorSpeedMultiplier } from '@/core/departments/logistics';
import { WAREHOUSE_COSTS, CONVEYOR_COSTS, MAX_WAREHOUSE_LEVEL, MAX_CONVEYOR_LEVEL } from '@/core/constants';

export function LogisticsPanel() {
  const planet = useGameStore((s) => s.planets[s.activePlanetId]);
  const buyWarehouse = useGameStore((s) => s.buyWarehouseUpgrade);
  const buyConveyor = useGameStore((s) => s.buyConveyorUpgrade);

  const { warehouseLevel, conveyorLevel } = planet.logistics;
  const capacity = getStorageCapacity(planet);
  const conveyorMult = getConveyorSpeedMultiplier(planet);
  const conveyorBonus = Math.round((1 - conveyorMult) * 100);

  const warehouseCost = warehouseLevel < MAX_WAREHOUSE_LEVEL ? WAREHOUSE_COSTS[warehouseLevel] : null;
  const conveyorCost = conveyorLevel < MAX_CONVEYOR_LEVEL ? CONVEYOR_COSTS[conveyorLevel] : null;
  const canBuyWarehouse = warehouseCost !== null && planet.credits >= warehouseCost;
  const canBuyConveyor = conveyorCost !== null && planet.credits >= conveyorCost;

  return (
    <div className="space-y-4 max-w-2xl">
      <h1 className="text-3xl font-bold tracking-tight text-slate-100">Logistics</h1>
      <p className="text-sm text-slate-400">Manage storage capacity and transport speed.</p>

      <div className="grid grid-cols-2 gap-3">
        <Panel>
          <div className="text-xs text-slate-500 mb-1">Storage Capacity</div>
          <div className="text-3xl font-bold text-yellow-400 font-mono">{capacity}</div>
          <div className="text-xs text-slate-600 mt-0.5">per resource slot</div>
        </Panel>
        <Panel>
          <div className="text-xs text-slate-500 mb-1">Conveyor Speed</div>
          <div className="text-3xl font-bold text-orange-400 font-mono">+{conveyorBonus}%</div>
          <div className="text-xs text-slate-600 mt-0.5">fabrication speed</div>
        </Panel>
      </div>

      <Panel title="Warehouse">
        <div className="flex justify-between items-center">
          <div>
            <div className="text-sm text-slate-300">Level {warehouseLevel} / {MAX_WAREHOUSE_LEVEL}</div>
            <div className="text-xs text-slate-500 mt-0.5">+{capacity} storage per resource slot</div>
          </div>
          {warehouseCost !== null ? (
            <button
              onClick={buyWarehouse}
              disabled={!canBuyWarehouse}
              className={`px-3 py-1.5 rounded text-sm font-medium transition-colors ${canBuyWarehouse ? 'bg-yellow-600 hover:bg-yellow-500 text-white' : 'bg-slate-700 text-slate-500 cursor-not-allowed'}`}
            >
              Upgrade ({warehouseCost}C)
            </button>
          ) : (
            <span className="text-xs text-slate-500">MAX</span>
          )}
        </div>
      </Panel>

      <Panel title="Conveyor Systems">
        <div className="flex justify-between items-center">
          <div>
            <div className="text-sm text-slate-300">Level {conveyorLevel} / {MAX_CONVEYOR_LEVEL}</div>
            <div className="text-xs text-slate-500 mt-0.5">+20% fabrication speed per level</div>
          </div>
          {conveyorCost !== null ? (
            <button
              onClick={buyConveyor}
              disabled={!canBuyConveyor}
              className={`px-3 py-1.5 rounded text-sm font-medium transition-colors ${canBuyConveyor ? 'bg-orange-600 hover:bg-orange-500 text-white' : 'bg-slate-700 text-slate-500 cursor-not-allowed'}`}
            >
              Upgrade ({conveyorCost}C)
            </button>
          ) : (
            <span className="text-xs text-slate-500">MAX</span>
          )}
        </div>
      </Panel>

      <Panel title="Inventory Usage">
        {Object.keys(planet.inventory).length === 0 ? (
          <div className="text-sm text-slate-500 text-center py-2">No resources stored.</div>
        ) : (
          <div className="space-y-2">
            {Object.entries(planet.inventory).map(([id, amount]) => (
              <div key={id} className="flex justify-between items-center text-sm">
                <span className="text-slate-400 capitalize">{id.replace(/_/g, ' ')}</span>
                <span className={`font-mono ${(amount ?? 0) >= capacity ? 'text-red-400' : 'text-slate-300'}`}>
                  {amount ?? 0} / {capacity}
                </span>
              </div>
            ))}
          </div>
        )}
      </Panel>
    </div>
  );
}
