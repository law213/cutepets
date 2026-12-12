import {
  createInitialState,
  FURN_SCALE_MAX,
  FURN_SCALE_MIN,
  SAVE_KEY,
  SAVE_VERSION,
} from './data';
import type { FurnitureTypeId, GameState, Pet, PlacedFurniture } from './types';

function normalizeFurniture(piece: PlacedFurniture): PlacedFurniture {
  const rotation = ((Math.round((piece.rotation ?? 0) / 90) * 90) % 360 + 360) % 360;
  const scale = Math.min(
    FURN_SCALE_MAX,
    Math.max(FURN_SCALE_MIN, typeof piece.scale === 'number' ? piece.scale : 1),
  );
  return { ...piece, rotation, scale };
}

function normalizePet(pet: Pet, fallbackTime: number): Pet {
  return {
    ...pet,
    lastFedAt: pet.lastFedAt ?? fallbackTime,
    lastBathedAt: pet.lastBathedAt ?? pet.bornAt ?? fallbackTime,
    lastPoopAt: pet.lastPoopAt ?? 0,
    variant: pet.variant ?? 'classic',
    handsDirty: pet.handsDirty ?? false,
    handsDirtySince: pet.handsDirtySince ?? null,
    teethClean: typeof pet.teethClean === 'number' ? pet.teethClean : 88,
    hasCavities: pet.hasCavities ?? false,
    needsDoctor: pet.needsDoctor ?? false,
    needsDentist: pet.needsDentist ?? false,
    isWet: pet.isWet ?? false,
    wetSince: pet.wetSince ?? null,
  };
}

export function loadGame(): GameState {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as GameState;
    if (!parsed || typeof parsed !== 'object') return createInitialState();
    const base = createInitialState();
    const now = Date.now();
    return {
      ...base,
      ...parsed,
      version: SAVE_VERSION,
      stats: { ...base.stats, ...parsed.stats },
      daily: { ...base.daily, ...parsed.daily },
      inventory: Array.isArray(parsed.inventory) ? parsed.inventory : base.inventory,
      pets: Array.isArray(parsed.pets)
        ? parsed.pets.map((p) => normalizePet(p, now))
        : [],
      eggs: Array.isArray(parsed.eggs) ? parsed.eggs : [],
      messes: Array.isArray(parsed.messes)
        ? parsed.messes.map((m) => ({
            ...m,
            kind: m.kind === 'water' ? ('water' as const) : ('poop' as const),
          }))
        : [],
      ownedDecor: Array.isArray(parsed.ownedDecor) ? parsed.ownedDecor : ['meadow'],
      ownedFurniture: Array.isArray(parsed.ownedFurniture)
        ? (parsed.ownedFurniture as FurnitureTypeId[])
        : [],
      placedFurniture: Array.isArray(parsed.placedFurniture)
        ? (parsed.placedFurniture as PlacedFurniture[]).map(normalizeFurniture)
        : [],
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
