import React from 'react';
import { useGameStore } from '@/store/game-store';
import { getTutorialDirective } from '@/core/departments/tutorial';

export function TutorialOverlay() {
  const tutorial = useGameStore((s) => s.tutorial);
  const advanceTutorial = useGameStore((s) => s.advanceTutorial);
  const dismissTutorial = useGameStore((s) => s.dismissTutorial);

  const directive = getTutorialDirective(tutorial);
  if (!directive) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 w-80 bg-slate-800 border border-slate-600 rounded-lg shadow-2xl">
      <div className="p-4">
        <div className="text-xs font-mono text-blue-400 mb-1 tracking-widest">{directive.title}</div>
        <p className="text-sm text-slate-300 leading-relaxed">{directive.message}</p>
        <div className="flex gap-2 mt-3">
          <button
            onClick={advanceTutorial}
            className="flex-1 text-xs bg-blue-600 hover:bg-blue-500 text-white py-1.5 px-3 rounded transition-colors"
          >
            Got it →
          </button>
          <button
            onClick={dismissTutorial}
            className="text-xs text-slate-500 hover:text-slate-300 py-1.5 px-2 transition-colors"
          >
            Dismiss
          </button>
        </div>
      </div>
    </div>
  );
}
