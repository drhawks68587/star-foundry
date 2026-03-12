import { describe, it, expect } from 'vitest';
import { createInitialState } from '@/core/state';
import { checkAchievements, buyInfluencePerk } from '@/core/departments/achievements';

describe('checkAchievements', () => {
  it('grants first_credit when planet has >= 1 credit', () => {
    const s = createInitialState();
    s.planets[s.activePlanetId].credits = 1;
    const result = checkAchievements(s.achievements, s);
    expect(result.earned.first_credit).toBe(true);
    expect(result.totalInfluence).toBe(1);
  });

  it('does not double-grant already earned achievement', () => {
    const s = createInitialState();
    s.planets[s.activePlanetId].credits = 1;
    const once = checkAchievements(s.achievements, s);
    const twice = checkAchievements(once, s);
    expect(twice.totalInfluence).toBe(1);
  });

  it('grants credits_1k at 1000 credits', () => {
    const s = createInitialState();
    s.planets[s.activePlanetId].credits = 1000;
    const result = checkAchievements(s.achievements, s);
    expect(result.earned.credits_1k).toBe(true);
  });

  it('grants first_prestige when expansionCount >= 1', () => {
    const s = { ...createInitialState(), prestige: { ...createInitialState().prestige, expansionCount: 1 } };
    const result = checkAchievements(s.achievements, s);
    expect(result.earned.first_prestige).toBe(true);
  });
});

describe('buyInfluencePerk', () => {
  it('returns null if already owned', () => {
    const ach = { ...createInitialState().achievements, unlockedPerks: { quick_start: true as const } };
    expect(buyInfluencePerk(ach, 'quick_start')).toBeNull();
  });

  it('returns null if insufficient influence', () => {
    const ach = createInitialState().achievements;
    expect(buyInfluencePerk(ach, 'quick_start')).toBeNull();
  });

  it('purchases quick_start when 2 influence available', () => {
    const ach = { ...createInitialState().achievements, totalInfluence: 2 };
    const result = buyInfluencePerk(ach, 'quick_start');
    expect(result?.unlockedPerks.quick_start).toBe(true);
    expect(result?.spentInfluence).toBe(2);
  });
});
