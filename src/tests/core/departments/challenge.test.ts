import { describe, it, expect } from 'vitest';
import { createInitialState, createInitialPlanet } from '@/core/state';
import { startChallenge, isChallengeComplete, applyChallengeMods } from '@/core/departments/challenge';

describe('startChallenge', () => {
  it('starts a challenge when none active', () => {
    const ch = createInitialState().challenge;
    const result = startChallenge(ch, 'speed_run', 10);
    expect(result?.activeChallenge).toBe('speed_run');
    expect(result?.challengeStartTick).toBe(10);
  });

  it('returns null when challenge already active', () => {
    const ch = { ...createInitialState().challenge, activeChallenge: 'speed_run' as const };
    expect(startChallenge(ch, 'limited_workers', 0)).toBeNull();
  });
});

describe('isChallengeComplete', () => {
  it('false when no active challenge', () => {
    const ch = createInitialState().challenge;
    const p = createInitialPlanet('t', 'T');
    expect(isChallengeComplete(ch, p)).toBe(false);
  });

  it('speed_run: true when credits >= 10k and within 300 ticks', () => {
    const ch = { activeChallenge: 'speed_run' as const, challengeStartTick: 0, completedChallenges: {} };
    const p = { ...createInitialPlanet('t', 'T'), credits: 10000, tickCount: 100 };
    expect(isChallengeComplete(ch, p)).toBe(true);
  });

  it('speed_run: false when exceeded tick limit', () => {
    const ch = { activeChallenge: 'speed_run' as const, challengeStartTick: 0, completedChallenges: {} };
    const p = { ...createInitialPlanet('t', 'T'), credits: 10000, tickCount: 301 };
    expect(isChallengeComplete(ch, p)).toBe(false);
  });

  it('limited_workers: true after 300 ticks', () => {
    const ch = { activeChallenge: 'limited_workers' as const, challengeStartTick: 0, completedChallenges: {} };
    const p = { ...createInitialPlanet('t', 'T'), tickCount: 300 };
    expect(isChallengeComplete(ch, p)).toBe(true);
  });
});

describe('applyChallengeMods', () => {
  it('caps workers at 2 for limited_workers', () => {
    const ch = { activeChallenge: 'limited_workers' as const, challengeStartTick: 0, completedChallenges: {} };
    const p = { ...createInitialPlanet('t', 'T'), mining: { workers: 5, maxWorkers: 5, tickCount: 0 } };
    const result = applyChallengeMods(p, ch);
    expect(result.mining.workers).toBe(2);
    expect(result.mining.maxWorkers).toBe(2);
  });

  it('no mod when no active challenge', () => {
    const ch = createInitialState().challenge;
    const p = createInitialPlanet('t', 'T');
    expect(applyChallengeMods(p, ch)).toEqual(p);
  });
});
