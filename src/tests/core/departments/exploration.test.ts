import { describe, it, expect } from 'vitest';
import { canStartExpedition, startExpedition, tickExploration } from '@/core/departments/exploration';
import { createInitialPlanet } from '@/core/state';
import type { PlanetState, ExplorationState, Discovery } from '@/types/game-state';
import { EXPEDITION_COST, EXPEDITION_DURATION_TICKS, MAX_DISCOVERY_HISTORY } from '@/core/constants';

function makeExploration(overrides: Partial<ExplorationState> = {}): ExplorationState {
  return { expeditionActive: false, expeditionTickCount: 0, expeditionsCompleted: 0, discoveries: [], ...overrides };
}

function makePlanet(overrides: Partial<PlanetState> = {}): PlanetState {
  return { ...createInitialPlanet('p1', 'Test', 'rocky'), ...overrides };
}

describe('canStartExpedition', () => {
  it('returns false if expedition already active', () => {
    const p = makePlanet({ exploration: makeExploration({ expeditionActive: true }), credits: 200 });
    expect(canStartExpedition(p)).toBe(false);
  });

  it('returns false if insufficient credits', () => {
    const p = makePlanet({ credits: EXPEDITION_COST - 1 });
    expect(canStartExpedition(p)).toBe(false);
  });

  it('returns true when idle with enough credits', () => {
    const p = makePlanet({ credits: EXPEDITION_COST });
    expect(canStartExpedition(p)).toBe(true);
  });
});

describe('startExpedition', () => {
  it('returns null if cannot start', () => {
    const p = makePlanet({ credits: 0 });
    expect(startExpedition(p)).toBeNull();
  });

  it('deducts cost and activates expedition', () => {
    const p = makePlanet({ credits: 100 });
    const updated = startExpedition(p)!;
    expect(updated.credits).toBe(100 - EXPEDITION_COST);
    expect(updated.exploration.expeditionActive).toBe(true);
    expect(updated.exploration.expeditionTickCount).toBe(0);
  });
});

describe('tickExploration', () => {
  it('does nothing when no expedition active', () => {
    const p = makePlanet();
    const result = tickExploration(p, 12345);
    expect(result.exploration.expeditionTickCount).toBe(0);
    expect(result.exploration.expeditionsCompleted).toBe(0);
  });

  it('increments tick count during active expedition', () => {
    const p = makePlanet({ exploration: makeExploration({ expeditionActive: true, expeditionTickCount: 5 }) });
    const result = tickExploration(p, 12345);
    expect(result.exploration.expeditionTickCount).toBe(6);
    expect(result.exploration.expeditionActive).toBe(true);
  });

  it('completes expedition after EXPEDITION_DURATION_TICKS ticks', () => {
    const p = makePlanet({
      exploration: makeExploration({ expeditionActive: true, expeditionTickCount: EXPEDITION_DURATION_TICKS - 1 }),
    });
    const result = tickExploration(p, 99999);
    expect(result.exploration.expeditionActive).toBe(false);
    expect(result.exploration.expeditionTickCount).toBe(0);
    expect(result.exploration.expeditionsCompleted).toBe(1);
    expect(result.exploration.discoveries).toHaveLength(1);
  });

  it('adds discovery at front of list (newest first)', () => {
    const existingDiscovery: Discovery = { type: 'credits', amount: 100, discoveredAt: 0 };
    const p = makePlanet({
      exploration: makeExploration({
        expeditionActive: true,
        expeditionTickCount: EXPEDITION_DURATION_TICKS - 1,
        expeditionsCompleted: 1,
        discoveries: [existingDiscovery],
      }),
    });
    const result = tickExploration(p, 99999);
    expect(result.exploration.discoveries).toHaveLength(2);
    // New discovery is at index 0
    expect(result.exploration.discoveries[1]).toEqual(existingDiscovery);
  });

  it('caps discovery history at MAX_DISCOVERY_HISTORY', () => {
    const existing: Discovery[] = Array.from({ length: MAX_DISCOVERY_HISTORY }, (_, i) => ({
      type: 'credits' as const,
      amount: 100,
      discoveredAt: i,
    }));
    const p = makePlanet({
      exploration: makeExploration({
        expeditionActive: true,
        expeditionTickCount: EXPEDITION_DURATION_TICKS - 1,
        expeditionsCompleted: 5,
        discoveries: existing,
      }),
    });
    const result = tickExploration(p, 99999);
    expect(result.exploration.discoveries).toHaveLength(MAX_DISCOVERY_HISTORY);
  });
});
