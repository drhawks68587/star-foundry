import type { GameState, PlanetState } from '@/types/game-state';

const SAVE_KEY = 'star-foundry-v1';

/** Fills in fields added after a save was written, preventing crashes on old saves. */
function migratePlanet(raw: Record<string, unknown>): PlanetState {
  return {
    ...raw,
    typeId: (raw.typeId as PlanetState['typeId']) ?? 'rocky',
    power: {
      coalPlantPurchased: false,
      coalPlantTickCount: 0,
      nuclearReactorPurchased: false,
      fusionPlantPurchased: false,
      antimatterEnginePurchased: false,
      ...((raw.power as object) ?? {}),
    } as PlanetState['power'],
    tech: { researchPoints: 0, unlockedNodes: {}, labEquipmentLevel: 0, ...((raw.tech as object) ?? {}) } as PlanetState['tech'],
    assembly: (raw.assembly as PlanetState['assembly']) ?? { activeRecipeId: null, progressTicks: 0 },
    colony: (raw.colony as PlanetState['colony']) ?? { population: 2, maxPopulation: 5, growthTickCount: 0 },
    logistics: (raw.logistics as PlanetState['logistics']) ?? { warehouseLevel: 0, conveyorLevel: 0 },
    defense: (raw.defense as PlanetState['defense']) ?? { turretLevel: 0, wallLevel: 0, raidTickCount: 0, raidsSurvived: 0, raidsLost: 0 },
    exploration: (raw.exploration as PlanetState['exploration']) ?? { expeditionActive: false, expeditionTickCount: 0, expeditionsCompleted: 0, discoveries: [] },
  } as PlanetState;
}

export function serialize(state: GameState): string {
  return JSON.stringify(state);
}

export function deserialize(raw: string | null | undefined): GameState | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<GameState>;
    if (!parsed.activePlanetId || !parsed.planets) return null;
    const planets = Object.fromEntries(
      Object.entries(parsed.planets).map(([id, planet]) => [
        id,
        migratePlanet(planet as unknown as Record<string, unknown>),
      ])
    );
    const colonizedPlanetIds = parsed.colonizedPlanetIds ?? Object.keys(parsed.planets);
    const prestige = parsed.prestige ?? {
      expansionCount: 0,
      totalEp: 0,
      spentEp: 0,
      unlockedSkills: {},
      allTimeBestCredits: 0,
    };
    const settings = parsed.settings ?? { mode: 'standard' };
    const sectorConquest = parsed.sectorConquest ?? { sectorConquestCount: 0, totalSectorPoints: 0, spentSectorPoints: 0, unlockedPerks: {} };
    const galacticExpansion = parsed.galacticExpansion ?? { galacticExpansionCount: 0, totalGalacticPoints: 0, spentGalacticPoints: 0, unlockedPerks: {} };
    const achievements = parsed.achievements ?? { earned: {}, totalInfluence: 0, spentInfluence: 0, unlockedPerks: {} };
    const challenge = parsed.challenge ?? { activeChallenge: null, challengeStartTick: 0, completedChallenges: {} };
    const tutorial = parsed.tutorial ?? { currentStep: 0, dismissed: false };
    return { ...parsed, planets, colonizedPlanetIds, prestige, sectorConquest, galacticExpansion, achievements, challenge, tutorial, settings } as GameState;
  } catch {
    return null;
  }
}

export function saveToLocalStorage(state: GameState): void {
  try { localStorage.setItem(SAVE_KEY, serialize(state)); } catch { /* ignore quota/security errors */ }
}

export function loadFromLocalStorage(): GameState | null {
  try { return deserialize(localStorage.getItem(SAVE_KEY)); } catch { return null; }
}

export function exportSave(state: GameState): string {
  return serialize(state);
}

export function importSave(json: string): GameState | null {
  return deserialize(json);
}

export function hardReset(): void {
  try { localStorage.removeItem(SAVE_KEY); } catch { /* ignore */ }
}
