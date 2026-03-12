import { describe, it, expect } from 'vitest';
import { createInitialState } from '@/core/state';

describe('createInitialState', () => {
  it('creates planet-1 as active planet', () => {
    const state = createInitialState();
    expect(state.activePlanetId).toBe('planet-1');
    expect(state.planets['planet-1']).toBeDefined();
  });

  it('starts with zero credits and empty inventory', () => {
    const planet = createInitialState().planets['planet-1'];
    expect(planet.credits).toBe(0);
    expect(planet.inventory).toEqual({});
  });

  it('starts with no workers and no active recipes', () => {
    const planet = createInitialState().planets['planet-1'];
    expect(planet.mining.workers).toBe(0);
    expect(planet.smelting.activeRecipeId).toBeNull();
    expect(planet.fabrication.activeRecipeId).toBeNull();
  });

  it('starts with mining as active panel, not loaded', () => {
    const state = createInitialState();
    expect(state.ui.activePanel).toBe('mining');
    expect(state.ui.loaded).toBe(false);
  });
});
