import React from 'react';
import { useGameStore } from '@/store/game-store';
import { CHALLENGE_DEFS, isChallengeComplete } from '@/core/departments/challenge';
import { Panel } from '@/ui/shared/Panel';
import { Button } from '@/ui/shared/Button';

export function ChallengePanel() {
  const challenge = useGameStore((s) => s.challenge);
  const planet = useGameStore((s) => s.planets[s.activePlanetId]);
  const startChallenge = useGameStore((s) => s.startChallenge);

  const isComplete = challenge.activeChallenge ? isChallengeComplete(challenge, planet) : false;

  return (
    <Panel title="⚔️ Challenges">
      <div className="space-y-4">
        {challenge.activeChallenge && (
          <div className={`border rounded p-3 ${isComplete ? 'border-green-500 bg-green-950' : 'border-yellow-500 bg-yellow-950'}`}>
            <div className="text-sm font-medium text-slate-200">
              {isComplete ? '✅ Challenge Complete!' : '⚡ Challenge Active'}
            </div>
            <div className="text-xs text-slate-400 mt-0.5">
              {CHALLENGE_DEFS.find((d) => d.id === challenge.activeChallenge)?.name}
            </div>
            {!isComplete && (
              <div className="text-xs text-slate-500 mt-1">
                Ticks elapsed: {planet.tickCount - challenge.challengeStartTick}
              </div>
            )}
          </div>
        )}

        <div className="space-y-3">
          {CHALLENGE_DEFS.map((def) => {
            const isActive = challenge.activeChallenge === def.id;
            const isCompleted = !!challenge.completedChallenges[def.id];
            const canStart = challenge.activeChallenge === null;
            return (
              <div
                key={def.id}
                className={`border rounded p-3 ${
                  isCompleted ? 'border-green-600 bg-green-950' : isActive ? 'border-yellow-500' : 'border-slate-600'
                }`}
              >
                <div className="flex justify-between items-start gap-3">
                  <div className="flex-1">
                    <div className="text-sm font-medium text-slate-200 flex items-center gap-2">
                      {isCompleted && <span className="text-green-400">✅</span>}
                      {isActive && <span className="text-yellow-400">⚡</span>}
                      {def.name}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">{def.description}</div>
                    <div className="text-xs text-amber-400 mt-1">Reward: {def.reward}</div>
                  </div>
                  {!isCompleted && !isActive && (
                    <Button
                      onClick={() => startChallenge(def.id)}
                      disabled={!canStart}
                      variant="secondary"
                      className="shrink-0 text-xs"
                    >
                      Start
                    </Button>
                  )}
                  {isCompleted && (
                    <span className="text-green-400 text-xs font-mono shrink-0">Done</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </Panel>
  );
}
