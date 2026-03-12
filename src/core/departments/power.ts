import type { PlanetState } from '@/types/game-state';
import {
  MANUAL_GENERATOR_POWER,
  COAL_PLANT_POWER,
  COAL_PLANT_UPGRADE_BONUS,
  POWER_PER_MINER,
  POWER_SMELTING_ACTIVE,
  POWER_FABRICATION_ACTIVE,
  ASSEMBLY_POWER_COST,
  COAL_PLANT_COAL_CADENCE,
  SOLAR_PANEL_MW,
  NUCLEAR_REACTOR_MW,
  FUSION_PLANT_MW,
  ANTIMATTER_ENGINE_MW,
} from '@/core/constants';

/** Total power generation capacity for this planet (MW). */
export function getPowerCapacity(planet: PlanetState, capacityMultiplier = 1.0): number {
  let capacity = MANUAL_GENERATOR_POWER;
  if (planet.power.coalPlantPurchased) {
    capacity += COAL_PLANT_POWER;
    if (planet.tech?.unlockedNodes?.coal_plant_upgrade) {
      capacity += COAL_PLANT_UPGRADE_BONUS;
    }
  }
  if (planet.tech?.unlockedNodes?.solar_panel) {
    capacity += SOLAR_PANEL_MW;
  }
  if (planet.power.nuclearReactorPurchased) {
    capacity += NUCLEAR_REACTOR_MW;
  }
  if (planet.power.fusionPlantPurchased) {
    capacity += FUSION_PLANT_MW;
  }
  if (planet.power.antimatterEnginePurchased) {
    capacity += ANTIMATTER_ENGINE_MW;
  }
  return capacity * capacityMultiplier;
}

/**
 * Total power demand from all active departments (MW).
 * For display purposes only — use canPowerSmelting/canPowerFabrication for gating decisions,
 * as they apply mining-first priority ordering rather than simple sum comparison.
 */
export function getPowerDemand(planet: PlanetState): number {
  let demand = planet.mining.workers * POWER_PER_MINER;
  if (planet.smelting.activeRecipeId !== null) demand += POWER_SMELTING_ACTIVE;
  if (planet.fabrication.activeRecipeId !== null) demand += POWER_FABRICATION_ACTIVE;
  if (planet.assembly.activeRecipeId !== null) demand += ASSEMBLY_POWER_COST;
  return demand;
}

/** Power available after mining gets first priority. */
function powerAvailableAfterMining(planet: PlanetState, capacityMult = 1.0): number {
  return getPowerCapacity(planet, capacityMult) - planet.mining.workers * POWER_PER_MINER;
}

/** Whether there's enough capacity for smelting after mining takes its share. */
export function canPowerSmelting(planet: PlanetState, capacityMult = 1.0): boolean {
  return powerAvailableAfterMining(planet, capacityMult) >= POWER_SMELTING_ACTIVE;
}

/** Whether there's enough capacity for fabrication after mining + smelting take their shares. */
export function canPowerFabrication(planet: PlanetState, capacityMult = 1.0): boolean {
  const afterMining = powerAvailableAfterMining(planet, capacityMult);
  const smeltingUsed = planet.smelting.activeRecipeId !== null ? POWER_SMELTING_ACTIVE : 0;
  return afterMining - smeltingUsed >= POWER_FABRICATION_ACTIVE;
}

/** Whether there's enough capacity for assembly after mining + smelting + fabrication take their shares. */
export function canPowerAssembly(planet: PlanetState, capacityMult = 1.0): boolean {
  const afterMining = powerAvailableAfterMining(planet, capacityMult);
  const smeltingUsed = planet.smelting.activeRecipeId !== null ? POWER_SMELTING_ACTIVE : 0;
  const fabricationUsed = planet.fabrication.activeRecipeId !== null ? POWER_FABRICATION_ACTIVE : 0;
  return afterMining - smeltingUsed - fabricationUsed >= ASSEMBLY_POWER_COST;
}

/** Tick the coal plant: consume 1 coal every COAL_PLANT_COAL_CADENCE ticks. */
export function tickCoalPlant(planet: PlanetState): PlanetState {
  if (!planet.power.coalPlantPurchased) return planet;

  const nextCount = planet.power.coalPlantTickCount + 1;
  if (nextCount < COAL_PLANT_COAL_CADENCE) {
    return { ...planet, power: { ...planet.power, coalPlantTickCount: nextCount } };
  }

  // Cadence reached — consume coal (if available) and reset counter
  const coal = planet.inventory.coal ?? 0;
  return {
    ...planet,
    inventory: { ...planet.inventory, coal: Math.max(0, coal - 1) },
    power: { ...planet.power, coalPlantTickCount: 0 },
  };
}
