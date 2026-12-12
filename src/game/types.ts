export type Stage = 'baby' | 'child' | 'adult';
export type Mood = 'ecstatic' | 'happy' | 'okay' | 'tired' | 'sad' | 'sick' | 'sleeping';

export type SpeciesId =
  | 'bunbun'
  | 'puppup'
  | 'kitkit'
  | 'chirpy'
  | 'drago'
  | 'fluffo';

export type EggTypeId = 'common' | 'forest' | 'sky' | 'crystal' | 'rainbow';

/** Color morph shared by every species (classic, golden, forest, water, rainbow). */
export type PetVariant = 'classic' | 'golden' | 'forest' | 'water' | 'rainbow';
/** @deprecated Prefer PetVariant — kept as an alias for older dragon-only code. */
export type DragonVariant = PetVariant;

export type NeedKey = 'hunger' | 'happiness' | 'cleanliness' | 'energy' | 'health';

export interface Needs {
  hunger: number;
  happiness: number;
  cleanliness: number;
  energy: number;
  health: number;
}

export type MessKind = 'poop' | 'water';

export interface FloorMess {
  id: string;
  petId: string;
  /** Percent across the floor (0–100). */
  x: number;
  /** Percent down the floor area (0–100). */
  y: number;
  createdAt: number;
  /** Soft-serve mess vs bath splash puddle. */
  kind?: MessKind;
}

export type FurnitureTypeId = 'couch' | 'rug' | 'plant' | 'shelf' | 'lamp' | 'table';

export interface PlacedFurniture {
  id: string;
  type: FurnitureTypeId;
  /** Percent position in wall or floor zone. */
  x: number;
  y: number;
  /** Degrees clockwise (0 / 90 / 180 / 270). */
  rotation?: number;
  /** Visual scale (capped so pieces stay cozy, not huge). */
  scale?: number;
}

export interface Pet {
  id: string;
  name: string;
  species: SpeciesId;
  /** Color morph (classic / golden / forest / water / rainbow). */
  variant?: PetVariant;
  stage: Stage;
  bornAt: number;
  carePoints: number;
  needs: Needs;
  isSleeping: boolean;
  sleepUntil: number | null;
  lastFedAt: number;
  lastBathedAt: number;
  lastPoopAt: number;
  /** Dirty hands after using the toilet — must wash or get sick. */
  handsDirty: boolean;
  handsDirtySince: number | null;
  /** 100 = sparkling; low = plaque / cavities risk. */
  teethClean: number;
  hasCavities: boolean;
  /** Germ sickness from unwashed hands — needs a doctor visit. */
  needsDoctor: boolean;
  /** Tooth sickness from cavities — needs a dentist visit. */
  needsDentist: boolean;
  /** Soaking wet after a bath — needs a towel or they'll shake dry. */
  isWet: boolean;
  wetSince: number | null;
  eggType: EggTypeId;
}

export interface Egg {
  id: string;
  type: EggTypeId;
  startedAt: number;
  hatchAt: number;
  taps: number;
  tapsNeeded: number;
}

export interface InventoryItem {
  id: string;
  qty: number;
}

export interface DailyRewardState {
  lastClaimDay: string;
  streak: number;
}

export interface GameStats {
  eggsHatched: number;
  totalFed: number;
  gamesPlayed: number;
  coinsEarned: number;
  petsRaisedToAdult: number;
  bathsGiven: number;
  medicineUsed: number;
}

export interface GameState {
  version: number;
  coins: number;
  pets: Pet[];
  eggs: Egg[];
  /** Poops left on the living-room floor. */
  messes: FloorMess[];
  activePetId: string | null;
  inventory: InventoryItem[];
  ownedDecor: string[];
  /** Furniture types unlocked via the shop. */
  ownedFurniture: FurnitureTypeId[];
  /** Furniture currently placed in the living room. */
  placedFurniture: PlacedFurniture[];
  activeRoom: string;
  achievements: Record<string, boolean>;
  claimedAchievements: string[];
  daily: DailyRewardState;
  soundEnabled: boolean;
  stats: GameStats;
  createdAt: number;
  lastTick: number;
  tutorialDone: boolean;
}

export interface SpeciesDef {
  id: SpeciesId;
  name: string;
  emoji: string;
  colors: { primary: string; secondary: string; accent: string; blush: string };
  personality: string;
}

export interface EggDef {
  id: EggTypeId;
  name: string;
  price: number;
  hatchMs: number;
  tapsNeeded: number;
  species: SpeciesId[];
  colors: [string, string, string];
  description: string;
}

export interface ShopItem {
  id: string;
  name: string;
  category: 'food' | 'toy' | 'decor' | 'egg' | 'medicine' | 'tool' | 'furniture';
  price: number;
  description: string;
  icon: string;
  effect?: Partial<Needs> & { energy?: number };
  eggType?: EggTypeId;
  roomId?: string;
  furnitureType?: FurnitureTypeId;
  stackable?: boolean;
}

export interface AchievementDef {
  id: string;
  name: string;
  description: string;
  icon: string;
  reward: number;
  check: (state: GameState) => boolean;
}

export type PanelId =
  | 'home'
  | 'care'
  | 'shop'
  | 'games'
  | 'eggs'
  | 'pets'
  | 'room'
  | 'achievements'
  | 'daily'
  | 'book'
  | 'bathroom'
  | 'kitchen';
