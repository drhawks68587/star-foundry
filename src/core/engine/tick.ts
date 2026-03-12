import type { GameState, PlanetState, PrestigeMultipliers } from '@/types/game-state';
import { TICK_MS, OFFLINE_CAP_HOURS } from '@/core/constants';
import { tickMining } from '@/core/departments/mining';
import { tickSmelting } from '@/core/departments/smelting';
import { tickFabrication } from '@/core/departments/fabrication';
import { tickAssembly } from '@/core/departments/assembly';
import { tickCoalPlant, canPowerSmelting, canPowerFabrication, canPowerAssembly } from '@/core/departments/power';
import { tickResearchPoints } from '@/core/departments/research';
import { tickColony } from '@/core/departments/colony';
import { computePrestigeMultipliers } from '@/core/departments/prestige';
import { capInventoryToStorage, getConveyorSpeedMultiplier } from '@/core/departments/logistics';
import { tickDefense } from '@/core/departments/defense';
import { tickExploration } from '@/core/departments/exploration';

function tickPlanet(planet: PlanetState, multipliers: PrestigeMultipliers, mode: import('@/types/game-state').GameMode): PlanetState {
  let p = planet;
  p = tickMining(p, multipliers.miningSpeed * multipliers.sectorMiningBoost);
  p = tickCoalPlant(p);
  // Snapshot power availability before production ticks mutate p
  const poweredSmelting = canPowerSmelting(p, multipliers.powerCapacity);
  const poweredFabrication = canPowerFabrication(p, multipliers.powerCapacity);
  const poweredAssembly = canPowerAssembly(p, multipliers.powerCapacity);
  p = tickSmelting(p, poweredSmelting, multipliers.smeltingSpeed);
  p = tickFabrication(p, poweredFabrication, getConveyorSpeedMultiplier(p));
  p = tickAssembly(p, poweredAssembly);
  p = tickResearchPoints(p);
  p = tickColony(p, multipliers.colonyGrowthInterval);
  p = tickDefense(p, mode);
  p = tickExploration(p, p.tickCount);
  // Post-tick: cap all inventory to storage capacity
  p = capInventoryToStorage(p);
  return { ...p, tickCount: p.tickCount + 1 };
}

/** Apply one game tick to the active planet. */
export function tick(state: GameState): GameState {
  const planet = state.planets[state.activePlanetId];
  if (!planet) return state;
  const multipliers = computePrestigeMultipliers(state.prestige, state.sectorConquest);
  const mode = state.settings?.mode ?? 'standard';
  let ticked = tickPlanet(planet, multipliers, mode);
  // Sandbox: bonus credits per tick for testing
  if (mode === 'sandbox') {
    ticked = { ...ticked, credits: ticked.credits + 100 };
  }
  return {
    ...state,
    planets: { ...state.planets, [state.activePlanetId]: ticked },
  };
}

/** Simulate ticks for time elapsed since lastSavedAt, capped at OFFLINE_CAP_HOURS. */
export function calculateOfflineProgress(state: GameState, lastSavedAt: number): GameState {
  const capMs = OFFLINE_CAP_HOURS * 60 * 60 * 1000;
  const elapsed = Math.min(Date.now() - lastSavedAt, capMs);
  const ticks = Math.floor(elapsed / TICK_MS);

  let current = state;
  for (let i = 0; i < ticks; i++) current = tick(current);
  return current;
}
