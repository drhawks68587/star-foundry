import type { GameState, PlanetState, PlanetTypeId } from '@/types/game-state';
import { COLONY_STARTING_POPULATION, COLONY_STARTING_MAX_POPULATION } from '@/core/constants';

export function createInitialPlanet(id: string, name: string, typeId: PlanetTypeId = 'rocky'): PlanetState {
  return {
    id,
    name,
    typeId,
    inventory: {},
    credits: 0,
    mining: { workers: 0, maxWorkers: 1, tickCount: 0 },
    smelting: { activeRecipeId: null, progressTicks: 0 },
    fabrication: { activeRecipeId: null, progressTicks: 0 },
    assembly: { activeRecipeId: null, progressTicks: 0 },
    colony: {
      population: COLONY_STARTING_POPULATION,
      maxPopulation: COLONY_STARTING_MAX_POPULATION,
      growthTickCount: 0,
    },
    power: { coalPlantPurchased: false, coalPlantTickCount: 0 },
    tech: { researchPoints: 0, unlockedNodes: {} },
    tickCount: 0,
    lastSavedAt: Date.now(),
  };
}

export function createInitialState(): GameState {
  const planet = createInitialPlanet('planet-1', 'Kepler Prime', 'rocky');
  return {
    activePlanetId: 'planet-1',
    colonizedPlanetIds: ['planet-1'],
    planets: { 'planet-1': planet },
    prestige: {
      expansionCount: 0,
      totalEp: 0,
      spentEp: 0,
      unlockedSkills: {},
      allTimeBestCredits: 0,
    },
    settings: { mode: 'standard' },
    ui: { activePanel: 'mining', loaded: false, offlineGains: null },
  };
}
