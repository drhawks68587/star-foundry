import { describe, it, expect, beforeEach } from 'vitest';
import { serialize, deserialize } from '@/core/save/save';
import { createInitialState } from '@/core/state';

describe('serialize/deserialize', () => {
  it('round-trips game state through JSON', () => {
    const state = createInitialState();
    const restored = deserialize(serialize(state));
    // Compare without ui.loaded (which may differ)
    expect(restored?.activePlanetId).toBe(state.activePlanetId);
    expect(restored?.planets['planet-1'].credits).toBe(0);
  });

  it('returns null for garbage input', () => {
    expect(deserialize('not json')).toBeNull();
    expect(deserialize(null)).toBeNull();
    expect(deserialize('')).toBeNull();
  });

  it('returns null if activePlanetId missing', () => {
    expect(deserialize('{"planets":{}}')).toBeNull();
  });
});
