import type { GameState, PlanetState } from '@/types/game-state';

export function createInitialPlanet(id: string, name: string): PlanetState {
  return {
    id,
    name,
    inventory: {},
    credits: 0,
    mining: { workers: 0, maxWorkers: 1, tickCount: 0 },
    smelting: { activeRecipeId: null, progressTicks: 0 },
    fabrication: { activeRecipeId: null, progressTicks: 0 },
    power: { coalPlantPurchased: false, coalPlantTickCount: 0 },
    tech: { researchPoints: 0, unlockedNodes: {} },
    tickCount: 0,
    lastSavedAt: Date.now(),
  };
}

export function createInitialState(): GameState {
  const planet = createInitialPlanet('planet-1', 'Kepler Prime');
  return {
    activePlanetId: 'planet-1',
    planets: { 'planet-1': planet },
    ui: { activePanel: 'mining', loaded: false, offlineGains: null },
  };
}
