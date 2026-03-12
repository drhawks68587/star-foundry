import { describe, it, expect } from 'vitest';
import { createInitialState } from '@/core/state';
import { canGalacticExpand, performGalacticExpansion, buyGalacticPerk } from '@/core/departments/galactic';
import { GALACTIC_EXPANSION_SECTOR_THRESHOLD } from '@/core/constants';

describe('canGalacticExpand', () => {
  it('false when sectorConquestCount < threshold', () => {
    const s = createInitialState();
    expect(canGalacticExpand(s)).toBe(false);
  });

  it('true when sectorConquestCount >= threshold', () => {
    const s = { ...createInitialState(), sectorConquest: { ...createInitialState().sectorConquest, sectorConquestCount: GALACTIC_EXPANSION_SECTOR_THRESHOLD } };
    expect(canGalacticExpand(s)).toBe(true);
  });
});

describe('performGalacticExpansion', () => {
  it('increments galacticExpansionCount', () => {
    const s = { ...createInitialState(), sectorConquest: { ...createInitialState().sectorConquest, sectorConquestCount: 2 } };
    const result = performGalacticExpansion(s);
    expect(result.galacticExpansion.galacticExpansionCount).toBe(1);
  });

  it('converts sector conquests to GP at 10 GP each', () => {
    const s = { ...createInitialState(), sectorConquest: { ...createInitialState().sectorConquest, sectorConquestCount: 3 } };
    const result = performGalacticExpansion(s);
    expect(result.galacticExpansion.totalGalacticPoints).toBe(30);
  });

  it('preserves achievements state', () => {
    const s = createInitialState();
    s.achievements.totalInfluence = 5;
    const result = performGalacticExpansion(s);
    expect(result.achievements.totalInfluence).toBe(5);
  });
});

describe('buyGalacticPerk', () => {
  it('returns null if already owned', () => {
    const ge = { ...createInitialState().galacticExpansion, unlockedPerks: { galactic_trade: true as const } };
    expect(buyGalacticPerk(ge, 'galactic_trade')).toBeNull();
  });

  it('returns null if insufficient GP', () => {
    const ge = createInitialState().galacticExpansion;
    expect(buyGalacticPerk(ge, 'galactic_trade')).toBeNull();
  });

  it('purchases perk when enough GP available', () => {
    const ge = { ...createInitialState().galacticExpansion, totalGalacticPoints: 10 };
    const result = buyGalacticPerk(ge, 'galactic_trade');
    expect(result?.unlockedPerks.galactic_trade).toBe(true);
    expect(result?.spentGalacticPoints).toBe(5);
  });
});
