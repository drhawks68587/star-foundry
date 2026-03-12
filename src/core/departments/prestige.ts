import type { GameState, PrestigeState, EpSkillId, PrestigeMultipliers, SectorConquestState, SectorPerkId } from '@/types/game-state';
import { createInitialPlanet } from '@/core/state';
import { SECTOR_CONQUEST_EXPANSION_THRESHOLD, SECTOR_PERK_COSTS } from '@/core/constants';

export function computePrestigeMultipliers(prestige: PrestigeState, sectorConquest?: SectorConquestState): PrestigeMultipliers {
  const s = prestige.unlockedSkills;
  const sp = sectorConquest?.unlockedPerks ?? {};
  return {
    miningSpeed: s.swift_mining ? 1.25 : 1.0,
    smeltingSpeed: s.efficient_smelting ? 0.9 : 1.0,
    colonyGrowthInterval: s.expert_workers ? 40 : 60,
    powerCapacity: s.power_surplus ? 1.2 : 1.0,
    sellPriceMultiplier: s.credits_multiplier ? 2.0 : 1.0,
    sectorMiningBoost: sp.sector_mining_boost ? 1.5 : 1.0,
  };
}

export function canSectorConquest(state: GameState): boolean {
  return state.prestige.expansionCount >= SECTOR_CONQUEST_EXPANSION_THRESHOLD;
}

export function performSectorConquest(state: GameState): GameState {
  const availableEp = state.prestige.totalEp - state.prestige.spentEp;
  const earnedSp = Math.max(0, Math.floor(availableEp));

  const planet = state.planets[state.activePlanetId];
  const freshPlanet = createInitialPlanet(state.activePlanetId, planet.name, planet.typeId);

  return {
    ...state,
    planets: { [state.activePlanetId]: freshPlanet },
    colonizedPlanetIds: [state.activePlanetId],
    prestige: {
      expansionCount: 0,
      totalEp: 0,
      spentEp: 0,
      unlockedSkills: {},
      allTimeBestCredits: 0,
    },
    sectorConquest: {
      ...state.sectorConquest,
      sectorConquestCount: state.sectorConquest.sectorConquestCount + 1,
      totalSectorPoints: state.sectorConquest.totalSectorPoints + earnedSp,
    },
  };
}

export function buySectorPerk(sc: SectorConquestState, perkId: SectorPerkId): SectorConquestState | null {
  if (sc.unlockedPerks[perkId]) return null;
  const cost = SECTOR_PERK_COSTS[perkId] ?? 999;
  const available = sc.totalSectorPoints - sc.spentSectorPoints;
  if (available < cost) return null;
  return {
    ...sc,
    spentSectorPoints: sc.spentSectorPoints + cost,
    unlockedPerks: { ...sc.unlockedPerks, [perkId]: true },
  };
}

export const EP_SKILL_COSTS: Record<EpSkillId, number> = {
  swift_mining: 5,
  efficient_smelting: 5,
  expert_workers: 10,
  power_surplus: 10,
  credits_multiplier: 25,
};

/** EP formula: floor(log10(credits / 1000) * 3), minimum 0 */
export function calculateEp(bestCredits: number): number {
  if (bestCredits < 1000) return 0;
  return Math.floor(Math.log10(bestCredits / 1000) * 3);
}

export function canExpand(prestige: PrestigeState): boolean {
  return calculateEp(prestige.allTimeBestCredits) > 0;
}

export function performExpansion(state: GameState): GameState {
  const planet = state.planets[state.activePlanetId];
  const bestCredits = Math.max(state.prestige.allTimeBestCredits, planet.credits);
  const earnedEp = calculateEp(bestCredits);

  // Reset active planet (fresh start)
  const freshPlanet = createInitialPlanet(state.activePlanetId, planet.name, planet.typeId);

  return {
    ...state,
    planets: { ...state.planets, [state.activePlanetId]: freshPlanet },
    prestige: {
      ...state.prestige,
      expansionCount: state.prestige.expansionCount + 1,
      totalEp: state.prestige.totalEp + earnedEp,
      allTimeBestCredits: bestCredits,
    },
  };
}

export function buyEpSkill(prestige: PrestigeState, skillId: EpSkillId): PrestigeState | null {
  if (prestige.unlockedSkills[skillId]) return null;
  const cost = EP_SKILL_COSTS[skillId];
  const available = prestige.totalEp - prestige.spentEp;
  if (available < cost) return null;
  return {
    ...prestige,
    spentEp: prestige.spentEp + cost,
    unlockedSkills: { ...prestige.unlockedSkills, [skillId]: true },
  };
}
