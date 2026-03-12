import type { GameState, PlanetState } from '@/types/game-state';
import { TICK_MS, OFFLINE_CAP_HOURS } from '@/core/constants';
import { tickMining } from '@/core/departments/mining';
import { tickSmelting } from '@/core/departments/smelting';
import { tickFabrication } from '@/core/departments/fabrication';
import { tickAssembly } from '@/core/departments/assembly';
import { tickCoalPlant, canPowerSmelting, canPowerFabrication, canPowerAssembly } from '@/core/departments/power';
import { tickResearchPoints } from '@/core/departments/research';
import { tickColony } from '@/core/departments/colony';

function tickPlanet(planet: PlanetState): PlanetState {
  let p = planet;
  p = tickMining(p);
  p = tickCoalPlant(p);
  // Snapshot power availability before any production tick mutates p
  const poweredSmelting = canPowerSmelting(p);
  const poweredFabrication = canPowerFabrication(p);
  const poweredAssembly = canPowerAssembly(p);
  p = tickSmelting(p, poweredSmelting);
  p = tickFabrication(p, poweredFabrication);
  p = tickAssembly(p, poweredAssembly);
  p = tickResearchPoints(p);
  p = tickColony(p);
  return { ...p, tickCount: p.tickCount + 1 };
}

/** Apply one game tick to the active planet. */
export function tick(state: GameState): GameState {
  const planet = state.planets[state.activePlanetId];
  if (!planet) return state;
  return {
    ...state,
    planets: { ...state.planets, [state.activePlanetId]: tickPlanet(planet) },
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
