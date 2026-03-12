import type { PlanetState } from '@/types/game-state';
import { COLONY_GROWTH_TICKS } from '@/core/constants';

/** Tick the colony: increment growth timer, grow population when timer fires. */
export function tickColony(planet: PlanetState, growthInterval = COLONY_GROWTH_TICKS): PlanetState {
  const { colony } = planet;
  const nextTick = colony.growthTickCount + 1;

  if (nextTick >= growthInterval) {
    const canGrow = colony.population < colony.maxPopulation;
    return {
      ...planet,
      colony: {
        ...colony,
        population: canGrow ? colony.population + 1 : colony.population,
        growthTickCount: 0,
      },
    };
  }

  return {
    ...planet,
    colony: { ...colony, growthTickCount: nextTick },
  };
}
