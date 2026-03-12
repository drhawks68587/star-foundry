import { describe, it, expect } from 'vitest';
import { createInitialPlanet } from '@/core/state';
import type { PlanetState } from '@/types/game-state';
import { tickResearchPoints, unlockTech } from '@/core/departments/research';
import { RP_PER_TICK, RESEARCH_LAB_MULTIPLIER, COLONY_EXPANSION_BONUS } from '@/core/constants';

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

  it('applies RESEARCH_LAB_MULTIPLIER when research_lab is unlocked', () => {
    const p: PlanetState = {
      ...createInitialPlanet('t', 'T'),
      tech: { researchPoints: 0, unlockedNodes: { research_lab: true }, labEquipmentLevel: 0 },
    };
    const result = tickResearchPoints(p);
    expect(result.tech.researchPoints).toBe(RP_PER_TICK * RESEARCH_LAB_MULTIPLIER);
  });

  it('accumulates at 1.5x rate over multiple ticks with research_lab', () => {
    let p: PlanetState = {
      ...createInitialPlanet('t', 'T'),
      tech: { researchPoints: 0, unlockedNodes: { research_lab: true }, labEquipmentLevel: 0 },
    };
    for (let i = 0; i < 10; i++) p = tickResearchPoints(p);
    expect(p.tech.researchPoints).toBe(10 * RP_PER_TICK * RESEARCH_LAB_MULTIPLIER);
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
      tech: { researchPoints: 50, unlockedNodes: {}, labEquipmentLevel: 0 },
    };
    // miner_slot_2 requires mining_yield_1
    expect(unlockTech(p, 'miner_slot_2')).toBeNull();
  });

  it('returns null when already unlocked', () => {
    const p: PlanetState = {
      ...createInitialPlanet('t', 'T'),
      tech: { researchPoints: 20, unlockedNodes: { mining_yield_1: true }, labEquipmentLevel: 0 },
    };
    expect(unlockTech(p, 'mining_yield_1')).toBeNull();
  });

  it('deducts RP and marks node unlocked on success', () => {
    const p: PlanetState = {
      ...createInitialPlanet('t', 'T'),
      tech: { researchPoints: 105, unlockedNodes: {}, labEquipmentLevel: 0 },
    };
    const result = unlockTech(p, 'mining_yield_1'); // costs 100
    expect(result).not.toBeNull();
    expect(result!.tech.researchPoints).toBe(5);
    expect(result!.tech.unlockedNodes.mining_yield_1).toBe(true);
  });

  it('unlocking miner_slot_2 sets mining.maxWorkers to 2', () => {
    const p: PlanetState = {
      ...createInitialPlanet('t', 'T'),
      tech: { researchPoints: 300, unlockedNodes: { mining_yield_1: true }, labEquipmentLevel: 0 },
    };
    const result = unlockTech(p, 'miner_slot_2'); // costs 250, prereq met
    expect(result).not.toBeNull();
    expect(result!.mining.maxWorkers).toBe(2);
  });

  it('unlocking a node with no side-effects does not change other state', () => {
    const p: PlanetState = {
      ...createInitialPlanet('t', 'T'),
      tech: { researchPoints: 200, unlockedNodes: {}, labEquipmentLevel: 0 },
    };
    const result = unlockTech(p, 'coal_cadence_1'); // costs 150
    expect(result!.mining.maxWorkers).toBe(1); // unchanged
    expect(result!.tech.unlockedNodes.coal_cadence_1).toBe(true);
  });

  it('unlocking colony_expansion_1 increases maxPopulation by COLONY_EXPANSION_BONUS', () => {
    const p: PlanetState = {
      ...createInitialPlanet('t', 'T'),
      tech: { researchPoints: 500, unlockedNodes: { copper_mining: true }, labEquipmentLevel: 0 },
    };
    const basePop = p.colony.maxPopulation;
    const result = unlockTech(p, 'colony_expansion_1'); // costs 450, prereq: copper_mining
    expect(result).not.toBeNull();
    expect(result!.colony.maxPopulation).toBe(basePop + COLONY_EXPANSION_BONUS);
    expect(result!.tech.unlockedNodes.colony_expansion_1).toBe(true);
  });

  it('unlocking copper_mining marks the node without side-effects', () => {
    const p: PlanetState = {
      ...createInitialPlanet('t', 'T'),
      tech: { researchPoints: 155, unlockedNodes: { coal_plant_upgrade: true }, labEquipmentLevel: 0 },
    };
    const result = unlockTech(p, 'copper_mining'); // costs 150, prereq: coal_plant_upgrade
    expect(result).not.toBeNull();
    expect(result!.tech.unlockedNodes.copper_mining).toBe(true);
    expect(result!.tech.researchPoints).toBe(5);
  });
});
