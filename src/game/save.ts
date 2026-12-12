import { createInitialState, SAVE_KEY, SAVE_VERSION } from './data';
import type { GameState } from './types';

export function loadGame(): GameState {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as GameState;
    if (!parsed || typeof parsed !== 'object') return createInitialState();
    const base = createInitialState();
    return {
      ...base,
      ...parsed,
      version: SAVE_VERSION,
      stats: { ...base.stats, ...parsed.stats },
      daily: { ...base.daily, ...parsed.daily },
      inventory: Array.isArray(parsed.inventory) ? parsed.inventory : base.inventory,
      pets: Array.isArray(parsed.pets) ? parsed.pets : [],
      eggs: Array.isArray(parsed.eggs) ? parsed.eggs : [],
      ownedDecor: Array.isArray(parsed.ownedDecor) ? parsed.ownedDecor : ['meadow'],
      achievements: parsed.achievements ?? {},
      claimedAchievements: Array.isArray(parsed.claimedAchievements)
        ? parsed.claimedAchievements
        : [],
    };
  } catch {
    return createInitialState();
  }
}

export function saveGame(state: GameState): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch {
    // quota or private mode — ignore
  }
}

export function resetGame(): GameState {
  localStorage.removeItem(SAVE_KEY);
  return createInitialState();
}
