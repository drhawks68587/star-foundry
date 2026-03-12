import { describe, it, expect } from 'vitest';
import { calculateEp, canExpand, performExpansion, buyEpSkill, canSectorConquest, performSectorConquest, buySectorPerk, computePrestigeMultipliers } from '@/core/departments/prestige';
import { createInitialState } from '@/core/state';
import type { SectorConquestState } from '@/types/game-state';

describe('Prestige EP calculation', () => {
  it('returns 0 EP for credits below 1000', () => {
    expect(calculateEp(500)).toBe(0);
  });

  it('returns 3 EP at 10K credits', () => {
    expect(calculateEp(10_000)).toBe(3);
  });

  it('returns 6 EP at 100K credits', () => {
    expect(calculateEp(100_000)).toBe(6);
  });

  it('returns 9 EP at 1M credits', () => {
    expect(calculateEp(1_000_000)).toBe(9);
  });
});

describe('Prestige expansion', () => {
  it('canExpand returns false if allTimeBestCredits below 1000', () => {
    const prestige = { expansionCount: 0, totalEp: 0, spentEp: 0, unlockedSkills: {}, allTimeBestCredits: 500 };
    expect(canExpand(prestige)).toBe(false);
  });

  it('canExpand returns true if allTimeBestCredits is 10K', () => {
    const prestige = { expansionCount: 0, totalEp: 0, spentEp: 0, unlockedSkills: {}, allTimeBestCredits: 10_000 };
    expect(canExpand(prestige)).toBe(true);
  });

  it('performExpansion resets planet and accumulates EP', () => {
    const state = createInitialState();
    const updatedState = {
      ...state,
      prestige: { ...state.prestige, allTimeBestCredits: 10_000 },
      planets: {
        ...state.planets,
        'planet-1': { ...state.planets['planet-1'], credits: 10_000 },
      },
    };
    const result = performExpansion(updatedState);
    expect(result.prestige.expansionCount).toBe(1);
    expect(result.prestige.totalEp).toBe(3);
    const planet = result.planets[result.activePlanetId];
    expect(planet.credits).toBe(0);
    expect(planet.inventory).toEqual({});
  });
});

describe('EP skill purchase', () => {
  it('buyEpSkill deducts EP and unlocks skill', () => {
    const prestige = { expansionCount: 1, totalEp: 10, spentEp: 0, unlockedSkills: {}, allTimeBestCredits: 10_000 };
    const result = buyEpSkill(prestige, 'swift_mining');
    expect(result?.unlockedSkills.swift_mining).toBe(true);
    expect(result?.spentEp).toBe(5);
  });

  it('buyEpSkill returns null if insufficient EP', () => {
    const prestige = { expansionCount: 1, totalEp: 3, spentEp: 0, unlockedSkills: {}, allTimeBestCredits: 10_000 };
    const result = buyEpSkill(prestige, 'swift_mining');
    expect(result).toBeNull();
  });

  it('buyEpSkill returns null if skill already owned', () => {
    const prestige = { expansionCount: 1, totalEp: 20, spentEp: 5, unlockedSkills: { swift_mining: true }, allTimeBestCredits: 10_000 };
    const result = buyEpSkill(prestige, 'swift_mining');
    expect(result).toBeNull();
  });
});

describe('Sector Conquest', () => {
  function makeStateWith3Expansions() {
    const state = createInitialState();
    return {
      ...state,
      prestige: { ...state.prestige, expansionCount: 3, totalEp: 20, spentEp: 0, allTimeBestCredits: 999999 },
    };
  }

  it('canSectorConquest returns false if expansionCount < 3', () => {
    const state = { ...createInitialState(), prestige: { ...createInitialState().prestige, expansionCount: 2 } };
    expect(canSectorConquest(state)).toBe(false);
  });

  it('canSectorConquest returns true when expansionCount >= 3', () => {
    expect(canSectorConquest(makeStateWith3Expansions())).toBe(true);
  });

  it('performSectorConquest converts EP to SP and resets prestige', () => {
    const state = makeStateWith3Expansions(); // totalEp=20, spentEp=0
    const result = performSectorConquest(state);
    expect(result.sectorConquest.totalSectorPoints).toBe(20);
    expect(result.prestige.totalEp).toBe(0);
    expect(result.prestige.spentEp).toBe(0);
    expect(result.prestige.expansionCount).toBe(0);
    expect(result.sectorConquest.sectorConquestCount).toBe(1);
  });

  it('performSectorConquest resets active planet to fresh state', () => {
    const state = makeStateWith3Expansions();
    const result = performSectorConquest(state);
    const planet = result.planets[result.activePlanetId];
    expect(planet.credits).toBe(0);
    expect(planet.mining.workers).toBe(0);
  });
});

describe('Sector Perk purchase', () => {
  const sc: SectorConquestState = {
    sectorConquestCount: 1,
    totalSectorPoints: 10,
    spentSectorPoints: 0,
    unlockedPerks: {},
  };

  it('returns null if perk already owned', () => {
    const owned = { ...sc, unlockedPerks: { auto_colonize: true } };
    expect(buySectorPerk(owned, 'auto_colonize')).toBeNull();
  });

  it('returns null if insufficient SP', () => {
    const broke = { ...sc, totalSectorPoints: 2 };
    expect(buySectorPerk(broke, 'auto_colonize')).toBeNull(); // costs 3
  });

  it('purchases perk and deducts SP', () => {
    const result = buySectorPerk(sc, 'auto_colonize')!;
    expect(result.spentSectorPoints).toBe(3);
    expect(result.unlockedPerks.auto_colonize).toBe(true);
  });
});

describe('computePrestigeMultipliers with sector perks', () => {
  it('applies sector_mining_boost (1.5x) when unlocked', () => {
    const state = createInitialState();
    const sc: SectorConquestState = {
      sectorConquestCount: 1,
      totalSectorPoints: 15,
      spentSectorPoints: 10,
      unlockedPerks: { sector_mining_boost: true },
    };
    const mults = computePrestigeMultipliers(state.prestige, sc);
    expect(mults.sectorMiningBoost).toBe(1.5);
  });

  it('defaults sectorMiningBoost to 1.0 when perk not unlocked', () => {
    const state = createInitialState();
    const mults = computePrestigeMultipliers(state.prestige, state.sectorConquest);
    expect(mults.sectorMiningBoost).toBe(1.0);
  });
});
