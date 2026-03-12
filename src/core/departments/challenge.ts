import type { ChallengeState, ChallengeModifierId, PlanetState } from '@/types/game-state';
import { CHALLENGE_DURATION_TICKS, SPEED_RUN_TARGET, SPEED_RUN_TICK_LIMIT } from '@/core/constants';

export interface ChallengeDef {
  id: ChallengeModifierId;
  name: string;
  description: string;
  reward: string;
}

export const CHALLENGE_DEFS: ChallengeDef[] = [
  {
    id: 'limited_workers',
    name: 'Skeleton Crew',
    description: 'Max 2 workers. Survive 300 ticks.',
    reward: '3 Influence',
  },
  {
    id: 'hostile_planet',
    name: 'Under Siege',
    description: 'Raids every 60 ticks. Survive 300 ticks.',
    reward: '3 Influence',
  },
  {
    id: 'resource_scarcity',
    name: 'Lean Times',
    description: 'Mining output halved. Survive 300 ticks.',
    reward: '3 Influence',
  },
  {
    id: 'speed_run',
    name: 'Speed Run',
    description: 'Reach 10,000 credits within 300 ticks.',
    reward: '5 Influence',
  },
];

export function startChallenge(
  challenge: ChallengeState,
  id: ChallengeModifierId,
  currentTick: number
): ChallengeState | null {
  if (challenge.activeChallenge !== null) return null;
  return { ...challenge, activeChallenge: id, challengeStartTick: currentTick };
}

export function isChallengeComplete(challenge: ChallengeState, planet: PlanetState): boolean {
  if (!challenge.activeChallenge) return false;
  const elapsed = planet.tickCount - challenge.challengeStartTick;
  if (challenge.activeChallenge === 'speed_run') {
    return planet.credits >= SPEED_RUN_TARGET && elapsed <= SPEED_RUN_TICK_LIMIT;
  }
  return elapsed >= CHALLENGE_DURATION_TICKS;
}

/** Apply challenge modifiers to a planet before ticking. */
export function applyChallengeMods(planet: PlanetState, challenge: ChallengeState): PlanetState {
  if (!challenge.activeChallenge) return planet;
  if (challenge.activeChallenge === 'limited_workers') {
    const cappedWorkers = Math.min(planet.mining.workers, 2);
    return { ...planet, mining: { ...planet.mining, workers: cappedWorkers, maxWorkers: 2 } };
  }
  return planet;
}
