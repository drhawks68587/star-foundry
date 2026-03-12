import type { GameState, GalacticExpansionState, GalacticPerkId } from '@/types/game-state';
import { GALACTIC_EXPANSION_SECTOR_THRESHOLD, GP_PER_SECTOR_CONQUEST, GALACTIC_PERK_COSTS } from '@/core/constants';
import { createInitialState } from '@/core/state';

export function canGalacticExpand(state: GameState): boolean {
  return state.sectorConquest.sectorConquestCount >= GALACTIC_EXPANSION_SECTOR_THRESHOLD;
}

export function performGalacticExpansion(state: GameState): GameState {
  const gpEarned = state.sectorConquest.sectorConquestCount * GP_PER_SECTOR_CONQUEST;
  const fresh = createInitialState();
  return {
    ...fresh,
    galacticExpansion: {
      ...state.galacticExpansion,
      galacticExpansionCount: state.galacticExpansion.galacticExpansionCount + 1,
      totalGalacticPoints: state.galacticExpansion.totalGalacticPoints + gpEarned,
    },
    achievements: state.achievements,
    settings: state.settings,
    ui: state.ui,
  };
}

export function buyGalacticPerk(ge: GalacticExpansionState, perkId: GalacticPerkId): GalacticExpansionState | null {
  if (ge.unlockedPerks[perkId]) return null;
  const cost = GALACTIC_PERK_COSTS[perkId] ?? 999;
  const available = ge.totalGalacticPoints - ge.spentGalacticPoints;
  if (available < cost) return null;
  return {
    ...ge,
    spentGalacticPoints: ge.spentGalacticPoints + cost,
    unlockedPerks: { ...ge.unlockedPerks, [perkId]: true },
  };
}
