import type { PlanetState } from '@/types/game-state';
import {
  BASE_STORAGE_CAPACITY,
  WAREHOUSE_LEVEL_BONUS,
  MAX_WAREHOUSE_LEVEL,
  WAREHOUSE_COSTS,
  MAX_CONVEYOR_LEVEL,
  CONVEYOR_COSTS,
  CONVEYOR_SPEED_BONUS_PER_LEVEL,
} from '@/core/constants';

/** Total per-resource storage capacity based on warehouse level. */
export function getStorageCapacity(planet: PlanetState): number {
  return BASE_STORAGE_CAPACITY + planet.logistics.warehouseLevel * WAREHOUSE_LEVEL_BONUS;
}

/**
 * Conveyor speed multiplier applied to fabrication batch duration.
 * Values < 1.0 mean faster (e.g. 0.8 = 20% fewer ticks needed).
 */
export function getConveyorSpeedMultiplier(planet: PlanetState): number {
  return Math.max(0.2, 1.0 - planet.logistics.conveyorLevel * CONVEYOR_SPEED_BONUS_PER_LEVEL);
}

/** Buy next warehouse level. Returns updated planet or null on failure. */
export function buyWarehouseUpgrade(planet: PlanetState): PlanetState | null {
  const { warehouseLevel } = planet.logistics;
  if (warehouseLevel >= MAX_WAREHOUSE_LEVEL) return null;
  const cost = WAREHOUSE_COSTS[warehouseLevel];
  if (planet.credits < cost) return null;
  return {
    ...planet,
    credits: planet.credits - cost,
    logistics: { ...planet.logistics, warehouseLevel: warehouseLevel + 1 },
  };
}

/** Buy next conveyor level. Returns updated planet or null on failure. */
export function buyConveyorUpgrade(planet: PlanetState): PlanetState | null {
  const { conveyorLevel } = planet.logistics;
  if (conveyorLevel >= MAX_CONVEYOR_LEVEL) return null;
  const cost = CONVEYOR_COSTS[conveyorLevel];
  if (planet.credits < cost) return null;
  return {
    ...planet,
    credits: planet.credits - cost,
    logistics: { ...planet.logistics, conveyorLevel: conveyorLevel + 1 },
  };
}

/** Cap all inventory values to the planet's storage capacity. Called post-tick. */
export function capInventoryToStorage(planet: PlanetState): PlanetState {
  const cap = getStorageCapacity(planet);
  const capped = { ...planet.inventory };
  for (const key of Object.keys(capped) as (keyof typeof capped)[]) {
    const val = capped[key];
    if (val !== undefined && val > cap) capped[key] = cap;
  }
  return { ...planet, inventory: capped };
}
