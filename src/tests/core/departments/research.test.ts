import { describe, it, expect } from 'vitest';
import { createInitialPlanet } from '@/core/state';
import type { PlanetState } from '@/types/game-state';
import { tickResearchPoints, unlockTech } from '@/core/departments/research';
import { RP_PER_TICK } from '@/core/constants';

describe('tickResearchPoints', () => {
  it('adds RP_PER_TICK each tick', () => {
    const p = createInitialPlanet('t', 'T');
    const result = tickResearchPoints(p);
    expect(result.tech.researchPoints).toBe(RP_PER_TICK);
  });

  it('accumulates correctly over multiple ticks', () => {
    let p = createInitialPlanet('t', 'T');
    for (let i = 0; i < 10; i++) p = tickResearchPoints(p);
    expect(p.tech.researchPoints).toBe(10 * RP_PER_TICK);
  });
});

describe('unlockTech', () => {
  it('returns null when insufficient RP', () => {
    const p = createInitialPlanet('t', 'T'); // 0 RP, mining_yield_1 costs 10
    expect(unlockTech(p, 'mining_yield_1')).toBeNull();
  });

  it('returns null when prerequisites not met', () => {
    const p: PlanetState = {
      ...createInitialPlanet('t', 'T'),
      tech: { researchPoints: 50, unlockedNodes: {} },
    };
    // miner_slot_2 requires mining_yield_1
    expect(unlockTech(p, 'miner_slot_2')).toBeNull();
  });

  it('returns null when already unlocked', () => {
    const p: PlanetState = {
      ...createInitialPlanet('t', 'T'),
      tech: { researchPoints: 20, unlockedNodes: { mining_yield_1: true } },
    };
    expect(unlockTech(p, 'mining_yield_1')).toBeNull();
  });

  it('deducts RP and marks node unlocked on success', () => {
    const p: PlanetState = {
      ...createInitialPlanet('t', 'T'),
      tech: { researchPoints: 15, unlockedNodes: {} },
    };
    const result = unlockTech(p, 'mining_yield_1'); // costs 10
    expect(result).not.toBeNull();
    expect(result!.tech.researchPoints).toBe(5);
    expect(result!.tech.unlockedNodes.mining_yield_1).toBe(true);
  });

  it('unlocking miner_slot_2 sets mining.maxWorkers to 2', () => {
    const p: PlanetState = {
      ...createInitialPlanet('t', 'T'),
      tech: { researchPoints: 30, unlockedNodes: { mining_yield_1: true } },
    };
    const result = unlockTech(p, 'miner_slot_2'); // costs 25, prereq met
    expect(result).not.toBeNull();
    expect(result!.mining.maxWorkers).toBe(2);
  });

  it('unlocking a node with no side-effects does not change other state', () => {
    const p: PlanetState = {
      ...createInitialPlanet('t', 'T'),
      tech: { researchPoints: 20, unlockedNodes: {} },
    };
    const result = unlockTech(p, 'coal_cadence_1'); // costs 15
    expect(result!.mining.maxWorkers).toBe(1); // unchanged
    expect(result!.tech.unlockedNodes.coal_cadence_1).toBe(true);
  });
});
