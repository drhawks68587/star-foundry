import type { GameState, AchievementState, AchievementId, InfluencePerkId } from '@/types/game-state';
import { INFLUENCE_PER_ACHIEVEMENT, INFLUENCE_PERK_COSTS } from '@/core/constants';

interface AchievementDef {
  id: AchievementId;
  name: string;
  description: string;
  check: (state: GameState) => boolean;
}

const ACHIEVEMENT_DEFS: AchievementDef[] = [
  {
    id: 'first_credit',
    name: 'First Credit',
    description: 'Earn your first credit.',
    check: (s) => (s.planets[s.activePlanetId]?.credits ?? 0) >= 1,
  },
  {
    id: 'first_worker',
    name: 'Workforce',
    description: 'Hire your first worker.',
    check: (s) => (s.planets[s.activePlanetId]?.mining.workers ?? 0) >= 1,
  },
  {
    id: 'credits_1k',
    name: 'Millionaire-ish',
    description: 'Accumulate 1,000 credits.',
    check: (s) => (s.planets[s.activePlanetId]?.credits ?? 0) >= 1000,
  },
  {
    id: 'credits_10k',
    name: 'Corporate',
    description: 'Accumulate 10,000 credits.',
    check: (s) => (s.planets[s.activePlanetId]?.credits ?? 0) >= 10000,
  },
  {
    id: 'credits_100k',
    name: 'Galactic Mogul',
    description: 'Accumulate 100,000 credits.',
    check: (s) => (s.planets[s.activePlanetId]?.credits ?? 0) >= 100000,
  },
  {
    id: 'first_prestige',
    name: 'New Horizons',
    description: 'Perform your first Solar System Expansion.',
    check: (s) => s.prestige.expansionCount >= 1,
  },
  {
    id: 'sector_conqueror',
    name: 'Sector Conqueror',
    description: 'Perform your first Sector Conquest.',
    check: (s) => s.sectorConquest.sectorConquestCount >= 1,
  },
  {
    id: 'fully_automated',
    name: 'Fully Automated',
    description: 'Unlock all Automation Era tech nodes.',
    check: (s) => {
      const nodes = s.planets[s.activePlanetId]?.tech.unlockedNodes;
      if (!nodes) return false;
      return !!(nodes.robotics_lab && nodes.drone_mining && nodes.auto_defense && nodes.fabrication_auto);
    },
  },
  {
    id: 'stellar_era',
    name: 'Among the Stars',
    description: 'Unlock any Stellar Era tech node.',
    check: (s) => {
      const nodes = s.planets[s.activePlanetId]?.tech.unlockedNodes;
      if (!nodes) return false;
      return !!(nodes.dyson_sphere || nodes.stellar_forge || nodes.endgame_ascension);
    },
  },
  {
    id: 'expedition_10',
    name: 'Explorer',
    description: 'Complete 10 expeditions.',
    check: (s) => (s.planets[s.activePlanetId]?.exploration.expeditionsCompleted ?? 0) >= 10,
  },
];

export const ACHIEVEMENT_DEFS_LIST = ACHIEVEMENT_DEFS;

/** Check all achievements and grant Influence for newly earned ones. */
export function checkAchievements(achievements: AchievementState, state: GameState): AchievementState {
  let updated = achievements;
  for (const def of ACHIEVEMENT_DEFS) {
    if (!updated.earned[def.id] && def.check(state)) {
      updated = {
        ...updated,
        earned: { ...updated.earned, [def.id]: true },
        totalInfluence: updated.totalInfluence + INFLUENCE_PER_ACHIEVEMENT,
      };
    }
  }
  return updated;
}

export function buyInfluencePerk(achievements: AchievementState, perkId: InfluencePerkId): AchievementState | null {
  if (achievements.unlockedPerks[perkId]) return null;
  const cost = INFLUENCE_PERK_COSTS[perkId] ?? 999;
  const available = achievements.totalInfluence - achievements.spentInfluence;
  if (available < cost) return null;
  return {
    ...achievements,
    spentInfluence: achievements.spentInfluence + cost,
    unlockedPerks: { ...achievements.unlockedPerks, [perkId]: true },
  };
}
