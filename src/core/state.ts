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
    power: { coalPlantPurchased: false, coalPlantTickCount: 0, nuclearReactorPurchased: false, fusionPlantPurchased: false, antimatterEnginePurchased: false },
    logistics: { warehouseLevel: 0, conveyorLevel: 0 },
    defense: { turretLevel: 0, wallLevel: 0, raidTickCount: 0, raidsSurvived: 0, raidsLost: 0 },
    exploration: { expeditionActive: false, expeditionTickCount: 0, expeditionsCompleted: 0, discoveries: [] },
    tech: { researchPoints: 0, unlockedNodes: {}, labEquipmentLevel: 0 },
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
    sectorConquest: {
      sectorConquestCount: 0,
      totalSectorPoints: 0,
      spentSectorPoints: 0,
      unlockedPerks: {},
    },
    galacticExpansion: {
      galacticExpansionCount: 0,
      totalGalacticPoints: 0,
      spentGalacticPoints: 0,
      unlockedPerks: {},
    },
    achievements: {
      earned: {},
      totalInfluence: 0,
      spentInfluence: 0,
      unlockedPerks: {},
    },
    challenge: {
      activeChallenge: null,
      challengeStartTick: 0,
      completedChallenges: {},
    },
    tutorial: {
      currentStep: 0,
      dismissed: false,
    },
    settings: { mode: 'standard' },
    ui: { activePanel: 'mining', loaded: false, offlineGains: null },
  };
}
