import { describe, it, expect } from 'vitest';
import { clickMine, tickMining, buyMiner } from '@/core/departments/mining';
import { createInitialPlanet } from '@/core/state';
import { CLICK_MINE_AMOUNT, FIRST_MINER_COST, MINER_ORE_PER_TICK, COPPER_MINE_CADENCE } from '@/core/constants';
import type { PlanetState } from '@/types/game-state';

describe('clickMine', () => {
  it('adds iron_ore on each click', () => {
    const p = createInitialPlanet('p1', 'Test');
    const after1 = clickMine(p);
    expect(after1.inventory.iron_ore).toBe(CLICK_MINE_AMOUNT);
    const after2 = clickMine(after1);
    expect(after2.inventory.iron_ore).toBe(2 * CLICK_MINE_AMOUNT);
  });
});

describe('tickMining', () => {
  it('does nothing with no workers', () => {
    const p = createInitialPlanet('p1', 'Test');
    expect(tickMining(p)).toEqual(p);
  });

  it('produces iron_ore each tick with 1 worker', () => {
    const p = { ...createInitialPlanet('p1', 'Test'), mining: { workers: 1, maxWorkers: 1, tickCount: 0 } };
    const after = tickMining(p);
    expect(after.inventory.iron_ore).toBe(MINER_ORE_PER_TICK);
  });

  it('produces coal on every 3rd mining tick', () => {
    let p = { ...createInitialPlanet('p1', 'Test'), mining: { workers: 1, maxWorkers: 1, tickCount: 0 } };
    p = tickMining(p); // tick 1
    p = tickMining(p); // tick 2
    expect(p.inventory.coal ?? 0).toBe(0);
    p = tickMining(p); // tick 3
    expect(p.inventory.coal).toBe(1);
  });
});

describe('buyMiner', () => {
  it('returns null if insufficient credits', () => {
    const p = createInitialPlanet('p1', 'Test');
    expect(buyMiner(p)).toBeNull();
  });

  it('deducts credits and increments workers', () => {
    const p = { ...createInitialPlanet('p1', 'Test'), credits: FIRST_MINER_COST };
    const after = buyMiner(p);
    expect(after).not.toBeNull();
    expect(after!.credits).toBe(0);
    expect(after!.mining.workers).toBe(1);
  });

  it('returns null if all worker slots are filled', () => {
    const p = {
      ...createInitialPlanet('p1', 'Test'),
      credits: FIRST_MINER_COST,
      mining: { workers: 1, maxWorkers: 1, tickCount: 0 },
    };
    expect(buyMiner(p)).toBeNull();
  });
});

describe('clickMine with tech', () => {
  it('mines 1 ore without mining_yield_1', () => {
    const p = createInitialPlanet('t', 'T');
    const result = clickMine(p);
    expect(result.inventory.iron_ore).toBe(1);
  });

  it('mines 2 ore with mining_yield_1 unlocked', () => {
    const p: PlanetState = {
      ...createInitialPlanet('t', 'T'),
      tech: { researchPoints: 0, unlockedNodes: { mining_yield_1: true }, labEquipmentLevel: 0 },
    };
    const result = clickMine(p);
    expect(result.inventory.iron_ore).toBe(2);
  });
});

describe('tickMining with coal_cadence_1 tech', () => {
  it('produces coal every 2 ticks with coal_cadence_1 unlocked', () => {
    const p: PlanetState = {
      ...createInitialPlanet('t', 'T'),
      mining: { workers: 1, maxWorkers: 1, tickCount: 0 },
      tech: { researchPoints: 0, unlockedNodes: { coal_cadence_1: true }, labEquipmentLevel: 0 },
    };
    let result = tickMining(p); // tick 1 — no coal yet (1 % 2 !== 0)
    expect(result.inventory.coal ?? 0).toBe(0);
    result = tickMining(result); // tick 2 — coal! (2 % 2 === 0)
    expect(result.inventory.coal ?? 0).toBe(1);
  });
});

describe('tickMining with copper_mining tech', () => {
  it('does not produce copper_ore without copper_mining tech', () => {
    const p: PlanetState = {
      ...createInitialPlanet('t', 'T'),
      mining: { workers: 1, maxWorkers: 1, tickCount: 0 },
    };
    // Run through COPPER_MINE_CADENCE ticks — no copper should appear
    let result = p;
    for (let i = 0; i < COPPER_MINE_CADENCE; i++) result = tickMining(result);
    expect(result.inventory.copper_ore ?? 0).toBe(0);
  });

  it('produces copper_ore every COPPER_MINE_CADENCE ticks with copper_mining unlocked', () => {
    const p: PlanetState = {
      ...createInitialPlanet('t', 'T'),
      mining: { workers: 1, maxWorkers: 1, tickCount: 0 },
      tech: { researchPoints: 0, unlockedNodes: { copper_mining: true }, labEquipmentLevel: 0 },
    };
    // Tick 1..4: no copper yet (COPPER_MINE_CADENCE = 5)
    let result = p;
    for (let i = 0; i < COPPER_MINE_CADENCE - 1; i++) result = tickMining(result);
    expect(result.inventory.copper_ore ?? 0).toBe(0);

    // Tick 5: copper produced
    result = tickMining(result);
    expect(result.inventory.copper_ore).toBe(1);
  });

  it('scales copper_ore output with worker count', () => {
    const p: PlanetState = {
      ...createInitialPlanet('t', 'T'),
      mining: { workers: 2, maxWorkers: 2, tickCount: 0 },
      tech: { researchPoints: 0, unlockedNodes: { copper_mining: true }, labEquipmentLevel: 0 },
    };
    let result = p;
    for (let i = 0; i < COPPER_MINE_CADENCE; i++) result = tickMining(result);
    expect(result.inventory.copper_ore).toBe(2);
  });
});
