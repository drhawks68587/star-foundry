import { describe, it, expect } from 'vitest';
import { tick, calculateOfflineProgress } from '@/core/engine/tick';
import { createInitialState } from '@/core/state';
import { SMELTING_RECIPES } from '@/data/departments';
import { OFFLINE_CAP_HOURS } from '@/core/constants';

describe('tick', () => {
  it('increments planet tickCount', () => {
    const state = createInitialState();
    const next = tick(state);
    expect(next.planets['planet-1'].tickCount).toBe(1);
  });

  it('runs mining: produces ore for worker', () => {
    let state = createInitialState();
    state = { ...state, planets: { 'planet-1': { ...state.planets['planet-1'], mining: { workers: 1, maxWorkers: 1, tickCount: 0 } } } };
    const next = tick(state);
    expect(next.planets['planet-1'].inventory.iron_ore).toBe(1);
  });

  it('runs smelting: advances progress', () => {
    let state = createInitialState();
    state = {
      ...state,
      planets: {
        'planet-1': {
          ...state.planets['planet-1'],
          inventory: { iron_ore: 10, coal: 5 },
          smelting: { activeRecipeId: SMELTING_RECIPES[0].id, progressTicks: 0 },
        },
      },
    };
    const next = tick(state);
    expect(next.planets['planet-1'].smelting.progressTicks).toBe(1);
  });
});

describe('calculateOfflineProgress', () => {
  it('applies correct number of ticks for elapsed time', () => {
    const state = createInitialState();
    const fiveSecondsAgo = Date.now() - 5000;
    const result = calculateOfflineProgress(state, fiveSecondsAgo);
    expect(result.planets['planet-1'].tickCount).toBe(5);
  });

  it('caps at OFFLINE_CAP_HOURS', () => {
    const state = createInitialState();
    const wayTooLongAgo = Date.now() - (OFFLINE_CAP_HOURS + 2) * 60 * 60 * 1000;
    const result = calculateOfflineProgress(state, wayTooLongAgo);
    expect(result.planets['planet-1'].tickCount).toBeLessThanOrEqual(OFFLINE_CAP_HOURS * 3600);
  });
});
