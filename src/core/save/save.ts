import type { GameState } from '@/types/game-state';

const SAVE_KEY = 'star-foundry-v1';

export function serialize(state: GameState): string {
  return JSON.stringify(state);
}

export function deserialize(raw: string | null | undefined): GameState | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<GameState>;
    if (!parsed.activePlanetId || !parsed.planets) return null;
    return parsed as GameState;
  } catch {
    return null;
  }
}

export function saveToLocalStorage(state: GameState): void {
  try { localStorage.setItem(SAVE_KEY, serialize(state)); } catch { /* ignore quota/security errors */ }
}

export function loadFromLocalStorage(): GameState | null {
  try { return deserialize(localStorage.getItem(SAVE_KEY)); } catch { return null; }
}
