import { describe, it, expect } from 'vitest';
import {
  getDefenseRating,
  getRaidStrength,
  tickDefense,
  buyTurretUpgrade,
  buyWallUpgrade,
} from '@/core/departments/defense';
import { createInitialPlanet } from '@/core/state';
import type { PlanetState, DefenseState } from '@/types/game-state';
import { RAID_INTERVAL_TICKS } from '@/core/constants';

function makeDefense(overrides: Partial<DefenseState> = {}): DefenseState {
  return { turretLevel: 0, wallLevel: 0, raidTickCount: 0, raidsSurvived: 0, raidsLost: 0, ...overrides };
}

function makePlanet(overrides: Partial<PlanetState> = {}): PlanetState {
  return { ...createInitialPlanet('p1', 'Test', 'rocky'), ...overrides };
}

describe('getDefenseRating', () => {
  it('returns 0 at levels 0/0', () => {
    expect(getDefenseRating(makePlanet())).toBe(0);
  });

  it('adds 15 per turret level', () => {
    const p = makePlanet({ defense: makeDefense({ turretLevel: 2 }) });
    expect(getDefenseRating(p)).toBe(30);
  });

  it('adds 10 per wall level', () => {
    const p = makePlanet({ defense: makeDefense({ wallLevel: 2 }) });
    expect(getDefenseRating(p)).toBe(20);
  });

  it('combines turrets and walls', () => {
    const p = makePlanet({ defense: makeDefense({ turretLevel: 3, wallLevel: 2 }) });
    expect(getDefenseRating(p)).toBe(65); // 3*15 + 2*10
  });
});

describe('getRaidStrength', () => {
  it('returns base strength when no raids survived yet', () => {
    expect(getRaidStrength(makePlanet())).toBe(10);
  });

  it('grows linearly with raids survived', () => {
    const p = makePlanet({ defense: makeDefense({ raidsSurvived: 3 }) });
    expect(getRaidStrength(p)).toBe(25); // 10 + 3*5
  });
});

describe('tickDefense', () => {
  it('does nothing in peaceful mode', () => {
    const p = makePlanet({ defense: makeDefense({ raidTickCount: 299 }) });
    const result = tickDefense(p, 'peaceful');
    expect(result.defense.raidTickCount).toBe(299);
    expect(result.defense.raidsSurvived).toBe(0);
  });

  it('does nothing in sandbox mode', () => {
    const p = makePlanet({ defense: makeDefense({ raidTickCount: 299 }) });
    const result = tickDefense(p, 'sandbox');
    expect(result.defense.raidTickCount).toBe(299);
  });

  it('increments raidTickCount each tick in standard mode', () => {
    const p = makePlanet();
    const result = tickDefense(p, 'standard');
    expect(result.defense.raidTickCount).toBe(1);
  });

  it('resets counter and increments raidsSurvived when defense wins', () => {
    // defense=65 > raidStrength=10 → survives
    const p = makePlanet({
      defense: makeDefense({ turretLevel: 3, wallLevel: 2, raidTickCount: RAID_INTERVAL_TICKS - 1 }),
    });
    const result = tickDefense(p, 'standard');
    expect(result.defense.raidTickCount).toBe(0);
    expect(result.defense.raidsSurvived).toBe(1);
    expect(result.defense.raidsLost).toBe(0);
  });

  it('resets counter, increments raidsLost, and removes resources when raid wins', () => {
    // defense=0 < raidStrength=10 → raid wins
    const p = makePlanet({
      inventory: { iron_ore: 50, coal: 30 },
      defense: makeDefense({ raidTickCount: RAID_INTERVAL_TICKS - 1 }),
    });
    const result = tickDefense(p, 'standard');
    expect(result.defense.raidTickCount).toBe(0);
    expect(result.defense.raidsLost).toBe(1);
    expect(result.defense.raidsSurvived).toBe(0);
    expect(result.inventory.iron_ore).toBe(30); // 50 - 20
    expect(result.inventory.coal).toBe(10);     // 30 - 20
  });

  it('does not reduce resources below 0', () => {
    const p = makePlanet({
      inventory: { iron_ore: 5 },
      defense: makeDefense({ raidTickCount: RAID_INTERVAL_TICKS - 1 }),
    });
    const result = tickDefense(p, 'standard');
    expect(result.inventory.iron_ore).toBe(0);
  });
});

describe('buyTurretUpgrade', () => {
  it('returns null at max level', () => {
    const p = makePlanet({ defense: makeDefense({ turretLevel: 3 }), credits: 9999 });
    expect(buyTurretUpgrade(p)).toBeNull();
  });

  it('returns null if insufficient credits', () => {
    const p = makePlanet({ credits: 50 });
    expect(buyTurretUpgrade(p)).toBeNull();
  });

  it('upgrades level 0→1 and deducts 100C', () => {
    const p = makePlanet({ credits: 200 });
    const updated = buyTurretUpgrade(p)!;
    expect(updated.defense.turretLevel).toBe(1);
    expect(updated.credits).toBe(100);
  });
});

describe('buyWallUpgrade', () => {
  it('returns null at max level', () => {
    const p = makePlanet({ defense: makeDefense({ wallLevel: 2 }), credits: 9999 });
    expect(buyWallUpgrade(p)).toBeNull();
  });

  it('upgrades level 0→1 and deducts 150C', () => {
    const p = makePlanet({ credits: 300 });
    const updated = buyWallUpgrade(p)!;
    expect(updated.defense.wallLevel).toBe(1);
    expect(updated.credits).toBe(150);
  });
});
