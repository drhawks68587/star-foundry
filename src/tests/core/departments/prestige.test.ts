import { describe, it, expect } from 'vitest';
import { calculateEp, canExpand, performExpansion, buyEpSkill } from '@/core/departments/prestige';
import { createInitialState } from '@/core/state';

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
