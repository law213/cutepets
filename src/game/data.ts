import type {
  AchievementDef,
  DragonVariant,
  EggDef,
  EggTypeId,
  FurnitureTypeId,
  GameState,
  PetVariant,
  ShopItem,
  SpeciesDef,
  SpeciesId,
} from './types';

type BreedColors = { primary: string; secondary: string; accent: string; blush: string };
type BreedDef = {
  id: PetVariant;
  name: string;
  personality: string;
  colors: BreedColors;
};

export type FurnitureDef = {
  id: FurnitureTypeId;
  name: string;
  price: number;
  icon: string;
  description: string;
  zone: 'wall' | 'floor';
  defaultX: number;
  defaultY: number;
};

export const SAVE_KEY = 'cutepets-save-v1';
export const SAVE_VERSION = 1;

export const NEED_DECAY_PER_HOUR: Record<string, number> = {
  hunger: 12,
  happiness: 8,
  cleanliness: 6,
  energy: 5,
  health: 0,
};

/** Below this, pets look stinky with leaves & sticks. */
export const DIRTY_THRESHOLD = 40;
/** Below this long enough, pets leave a mess on the floor. */
export const POOP_THRESHOLD = 22;
/** Below this, a food thought-bubble appears. */
export const HUNGER_THOUGHT_THRESHOLD = 40;
/** Minimum time between messes from the same pet. */
export const POOP_COOLDOWN_MS = 75_000;
/** Extra happiness drain per hour while floor messes remain. */
export const MESS_HAPPINESS_DRAIN_PER_HOUR = 22;

export const HUNGER_THOUGHTS: Record<string, string> = {
  bunbun: '🥕',
  puppup: '🦴',
  kitkit: '🐟',
  chirpy: '🌾',
  drago: '🍖',
  fluffo: '🍃',
};

export const SCOOPER_ID = 'tool_scooper';
export const TOWEL_ID = 'tool_towel';
/** Wait this long after a bath before a wet pet shakes water everywhere. */
export const SHAKE_DRY_MS = 9_000;
/** Happiness/health hit when someone slips on a puddle. */
export const SLIP_HAPPINESS_HIT = 14;
export const SLIP_HEALTH_HIT = 7;

export const FURNITURE: Record<FurnitureTypeId, FurnitureDef> = {
  couch: {
    id: 'couch',
    name: 'Cozy Couch',
    price: 60,
    icon: '🛋️',
    description: 'A soft teal sofa for lounging',
    zone: 'floor',
    defaultX: 22,
    defaultY: 72,
  },
  rug: {
    id: 'rug',
    name: 'Sunny Rug',
    price: 35,
    icon: '🟧',
    description: 'Warm oval rug for the floor',
    zone: 'floor',
    defaultX: 55,
    defaultY: 58,
  },
  plant: {
    id: 'plant',
    name: 'Leafy Plant',
    price: 28,
    icon: '🪴',
    description: 'A friendly corner plant',
    zone: 'wall',
    defaultX: 88,
    defaultY: 70,
  },
  shelf: {
    id: 'shelf',
    name: 'Wall Shelf',
    price: 40,
    icon: '📚',
    description: 'Tiny shelf with colorful orbs',
    zone: 'wall',
    defaultX: 78,
    defaultY: 35,
  },
  lamp: {
    id: 'lamp',
    name: 'Glow Lamp',
    price: 32,
    icon: '💡',
    description: 'Soft floor lamp light',
    zone: 'floor',
    defaultX: 88,
    defaultY: 55,
  },
  table: {
    id: 'table',
    name: 'Snack Table',
    price: 45,
    icon: '🪑',
    description: 'Little table for treats',
    zone: 'floor',
    defaultX: 48,
    defaultY: 78,
  },
};

/** Coins lost per hour for each sad pet. */
export const SAD_COIN_DRAIN_PER_HOUR = 14;

/** Unwashed hands start making pets sick after this long. */
export const HANDS_DIRTY_SICK_MS = 45_000;
/** Unwashed hands escalate to needing a doctor after this long. */
export const HANDS_DIRTY_DOCTOR_MS = 90_000;
/** Teeth cleanliness drains this much per hour without brushing. */
export const TEETH_DECAY_PER_HOUR = 18;
/** Below this teethClean, cavities can form. */
export const CAVITY_THRESHOLD = 28;
/** Doctor visit coin cost. */
export const DOCTOR_COST = 40;
/** Dentist visit coin cost. */
export const DENTIST_COST = 45;

/** Daily login treasures — cycles with streak day. */
export const DAILY_TREASURES: {
  id: string;
  name: string;
  icon: string;
  coins: number;
  items: { id: string; qty: number }[];
  blurb: string;
}[] = [
  {
    id: 'bronze',
    name: 'Bronze Chest',
    icon: '📦',
    coins: 30,
    items: [{ id: 'food_kibble', qty: 2 }],
    blurb: 'A simple starter chest',
  },
  {
    id: 'silver',
    name: 'Silver Chest',
    icon: '🎁',
    coins: 45,
    items: [
      { id: 'food_berries', qty: 1 },
      { id: 'toy_ball', qty: 1 },
    ],
    blurb: 'Treats and a toy inside',
  },
  {
    id: 'golden',
    name: 'Golden Chest',
    icon: '🏆',
    coins: 70,
    items: [
      { id: 'food_treat', qty: 2 },
      { id: 'medicine_basic', qty: 1 },
    ],
    blurb: 'Shiny rewards for loyal keepers',
  },
  {
    id: 'crystal',
    name: 'Crystal Chest',
    icon: '💎',
    coins: 90,
    items: [
      { id: 'food_feast', qty: 1 },
      { id: 'toy_flute', qty: 1 },
    ],
    blurb: 'Sparkly haul from the vault',
  },
  {
    id: 'rainbow',
    name: 'Rainbow Chest',
    icon: '🌈',
    coins: 120,
    items: [
      { id: 'food_feast', qty: 1 },
      { id: 'medicine_elixir', qty: 1 },
      { id: 'toy_yarn', qty: 1 },
    ],
    blurb: 'The grand daily prize',
  },
];

export function treasureForStreak(streak: number) {
  const idx = Math.max(0, (streak - 1) % DAILY_TREASURES.length);
  return DAILY_TREASURES[idx]!;
}

/** Care points needed to grow — baths no longer rush this. */
export const STAGE_THRESHOLDS = {
  child: 110,
  adult: 320,
};

/** Placed furniture scale limits (decorate mode). */
export const FURN_SCALE_MIN = 0.7;
export const FURN_SCALE_MAX = 1.25;
export const FURN_SCALE_STEP = 0.1;
/** Oven cook time for raw groceries. */
export const COOK_MS = 4_500;
/** Health hit when a pet eats raw food. */
export const RAW_FOOD_HEALTH_HIT = 38;
export const RAW_FOOD_HAPPINESS_HIT = 18;

/** Raw grocery id stored after buying (cook in the kitchen oven). */
export function rawFoodId(cookedId: string): string {
  return cookedId.endsWith('_raw') ? cookedId : `${cookedId}_raw`;
}

export function cookedFoodId(id: string): string {
  return id.endsWith('_raw') ? id.slice(0, -4) : id;
}

export function isRawFoodId(id: string): boolean {
  return id.endsWith('_raw');
}

export const SPECIES: Record<string, SpeciesDef> = {
  bunbun: {
    id: 'bunbun',
    name: 'Bunbun',
    emoji: '🐰',
    colors: {
      primary: '#e8d5c4',
      secondary: '#fff8f0',
      accent: '#c4a484',
      blush: '#f2a7b8',
    },
    personality: 'Gentle hopper who loves leafy snacks',
  },
  puppup: {
    id: 'puppup',
    name: 'Puppup',
    emoji: '🐶',
    colors: {
      primary: '#d4a574',
      secondary: '#f0e6d8',
      accent: '#8b6914',
      blush: '#ff8fa3',
    },
    personality: 'Loyal playmate with endless energy',
  },
  kitkit: {
    id: 'kitkit',
    name: 'Kitkit',
    emoji: '🐱',
    colors: {
      primary: '#f4c27a',
      secondary: '#fff8ee',
      accent: '#e8a040',
      blush: '#ff7b9c',
    },
    personality: 'Curious napper who adores yarn toys',
  },
  chirpy: {
    id: 'chirpy',
    name: 'Chirpy',
    emoji: '🐦',
    colors: {
      primary: '#7ec8e3',
      secondary: '#ffe08a',
      accent: '#4a9fc7',
      blush: '#ff9eb5',
    },
    personality: 'Cheerful songbird who loves seeds',
  },
  drago: {
    id: 'drago',
    name: 'Drago',
    emoji: '🐉',
    colors: {
      primary: '#5fbf8a',
      secondary: '#c5edd4',
      accent: '#2d8a5a',
      blush: '#ff8fab',
    },
    personality: 'Tiny dragon with a soft roar',
  },
  fluffo: {
    id: 'fluffo',
    name: 'Fluffo',
    emoji: '🦊',
    colors: {
      primary: '#f4a261',
      secondary: '#fff5eb',
      accent: '#e76f51',
      blush: '#ff8a9b',
    },
    personality: 'Clever fluffball who loves berries',
  },
};

const PET_VARIANTS: PetVariant[] = ['classic', 'golden', 'forest', 'water', 'rainbow'];

/** Color morphs for every species — classic matches SPECIES defaults. */
export const BREED_VARIANTS: Record<SpeciesId, Record<PetVariant, BreedDef>> = {
  bunbun: {
    classic: {
      id: 'classic',
      name: 'Bunbun',
      personality: 'Gentle hopper who loves leafy snacks',
      colors: { primary: '#e8d5c4', secondary: '#fff8f0', accent: '#c4a484', blush: '#f2a7b8' },
    },
    golden: {
      id: 'golden',
      name: 'Golden Bunny',
      personality: 'A sunlit rabbit with warm honey fur',
      colors: { primary: '#f0d078', secondary: '#fff8e0', accent: '#c9a227', blush: '#ff9aad' },
    },
    forest: {
      id: 'forest',
      name: 'Forest Bunny',
      personality: 'Mossy woodland hopper who naps under ferns',
      colors: { primary: '#a8c99a', secondary: '#f0f8e8', accent: '#5f8a4e', blush: '#f2a7b8' },
    },
    water: {
      id: 'water',
      name: 'Water Bunny',
      personality: 'Soft blue bunny who loves puddle splashes',
      colors: { primary: '#b8d4e8', secondary: '#f0f8ff', accent: '#5a8fbf', blush: '#ff9aad' },
    },
    rainbow: {
      id: 'rainbow',
      name: 'Rainbow Bunny',
      personality: 'Ultra-rare prism rabbit — every hop sparkles',
      colors: { primary: '#f7b6d2', secondary: '#fff0f8', accent: '#7ec8e3', blush: '#ff8fab' },
    },
  },
  puppup: {
    classic: {
      id: 'classic',
      name: 'Puppup',
      personality: 'Loyal playmate with endless energy',
      colors: { primary: '#d4a574', secondary: '#f0e6d8', accent: '#8b6914', blush: '#ff8fa3' },
    },
    golden: {
      id: 'golden',
      name: 'Golden Pup',
      personality: 'A shiny golden retriever vibe in tiny form',
      colors: { primary: '#e8c547', secondary: '#fff4c8', accent: '#b8860b', blush: '#ff9aad' },
    },
    forest: {
      id: 'forest',
      name: 'Forest Pup',
      personality: 'Trail pup who digs leafy treasure',
      colors: { primary: '#8fbc8f', secondary: '#e8f5e8', accent: '#3d6b3d', blush: '#ff8fa3' },
    },
    water: {
      id: 'water',
      name: 'Water Pup',
      personality: 'Splashy pup who chases river bubbles',
      colors: { primary: '#7eb8d4', secondary: '#e8f4fc', accent: '#2f6f96', blush: '#ff9aad' },
    },
    rainbow: {
      id: 'rainbow',
      name: 'Rainbow Pup',
      personality: 'Ultra-rare prism pup with a lucky bark',
      colors: { primary: '#ff9f7a', secondary: '#fff0f8', accent: '#9b59b6', blush: '#ff8fab' },
    },
  },
  kitkit: {
    classic: {
      id: 'classic',
      name: 'Kitkit',
      personality: 'Curious napper who adores yarn toys',
      colors: { primary: '#f4c27a', secondary: '#fff8ee', accent: '#e8a040', blush: '#ff7b9c' },
    },
    golden: {
      id: 'golden',
      name: 'Golden Kitten',
      personality: 'Glowy cat who purrs in sunbeams',
      colors: { primary: '#f0c94a', secondary: '#fff8d8', accent: '#d4a017', blush: '#ff7b9c' },
    },
    forest: {
      id: 'forest',
      name: 'Forest Kitten',
      personality: 'Leafy stealth cat of the underbrush',
      colors: { primary: '#9cbf7a', secondary: '#f2f8e8', accent: '#5a7a3a', blush: '#ff7b9c' },
    },
    water: {
      id: 'water',
      name: 'Water Kitten',
      personality: 'Misty blue cat who taps raindrops',
      colors: { primary: '#9ec5e0', secondary: '#eef6fc', accent: '#4a7fa8', blush: '#ff7b9c' },
    },
    rainbow: {
      id: 'rainbow',
      name: 'Rainbow Kitten',
      personality: 'Ultra-rare prism cat — yarn of every hue',
      colors: { primary: '#d4a5ff', secondary: '#fff0f8', accent: '#4dabf7', blush: '#ff8fab' },
    },
  },
  chirpy: {
    classic: {
      id: 'classic',
      name: 'Chirpy',
      personality: 'Cheerful songbird who loves seeds',
      colors: { primary: '#7ec8e3', secondary: '#ffe08a', accent: '#4a9fc7', blush: '#ff9eb5' },
    },
    golden: {
      id: 'golden',
      name: 'Golden Chirpy',
      personality: 'Sunny songbird with a honeyed tweet',
      colors: { primary: '#f0d060', secondary: '#fff8d0', accent: '#c9a020', blush: '#ff9eb5' },
    },
    forest: {
      id: 'forest',
      name: 'Forest Chirpy',
      personality: 'Canopy bird who sings in the trees',
      colors: { primary: '#6fbf7a', secondary: '#e8f8d8', accent: '#3d8a4a', blush: '#ff9eb5' },
    },
    water: {
      id: 'water',
      name: 'Water Chirpy',
      personality: 'Shorebird who chirps with the waves',
      colors: { primary: '#5eb0d4', secondary: '#d8f0ff', accent: '#2a7aa8', blush: '#ff9eb5' },
    },
    rainbow: {
      id: 'rainbow',
      name: 'Rainbow Chirpy',
      personality: 'Ultra-rare prism bird — songs of every color',
      colors: { primary: '#ff8fab', secondary: '#fff0f8', accent: '#69db7c', blush: '#ff8fab' },
    },
  },
  drago: {
    classic: {
      id: 'classic',
      name: 'Drago',
      personality: 'Tiny dragon with a soft roar',
      colors: { primary: '#5fbf8a', secondary: '#c5edd4', accent: '#2d8a5a', blush: '#ff8fab' },
    },
    golden: {
      id: 'golden',
      name: 'Golden Drago',
      personality: 'A rare shimmering dragon of warm light',
      colors: { primary: '#e8c547', secondary: '#fff4c8', accent: '#c49212', blush: '#ff9aad' },
    },
    forest: {
      id: 'forest',
      name: 'Forest Drago',
      personality: 'Mossy woodland dragon who loves leafy shade',
      colors: { primary: '#4a9a4e', secondary: '#d8f0c8', accent: '#2e6b32', blush: '#ff8fab' },
    },
    water: {
      id: 'water',
      name: 'Water Drago',
      personality: 'Splashy river dragon with a gentle ripple roar',
      colors: { primary: '#4aa8d8', secondary: '#d4f0ff', accent: '#1e6fa0', blush: '#ff9aad' },
    },
    rainbow: {
      id: 'rainbow',
      name: 'Rainbow Drago',
      personality: 'Ultra-rare prism dragon — luck itself hatched',
      colors: { primary: '#7ec8e3', secondary: '#fff0f8', accent: '#9b59b6', blush: '#ff8fab' },
    },
  },
  fluffo: {
    classic: {
      id: 'classic',
      name: 'Fluffo',
      personality: 'Clever fluffball who loves berries',
      colors: { primary: '#f4a261', secondary: '#fff5eb', accent: '#e76f51', blush: '#ff8a9b' },
    },
    golden: {
      id: 'golden',
      name: 'Golden Fluffo',
      personality: 'Gilded fox fluff who steals sunbeams',
      colors: { primary: '#e8b84a', secondary: '#fff4d8', accent: '#c49212', blush: '#ff8a9b' },
    },
    forest: {
      id: 'forest',
      name: 'Forest Fluffo',
      personality: 'Woodland fox who hides in ferns',
      colors: { primary: '#7a9e5a', secondary: '#eef5e0', accent: '#4a6b30', blush: '#ff8a9b' },
    },
    water: {
      id: 'water',
      name: 'Water Fluffo',
      personality: 'River fox who pads along cool stones',
      colors: { primary: '#6aafc8', secondary: '#e8f6fc', accent: '#2f7598', blush: '#ff8a9b' },
    },
    rainbow: {
      id: 'rainbow',
      name: 'Rainbow Fluffo',
      personality: 'Ultra-rare prism fox — berries of every hue',
      colors: { primary: '#ff8f6b', secondary: '#fff0f8', accent: '#9775fa', blush: '#ff8fab' },
    },
  },
};

/** @deprecated Prefer BREED_VARIANTS.drago — kept for existing imports. */
export const DRAGON_VARIANTS = BREED_VARIANTS.drago as Record<
  DragonVariant,
  BreedDef & { id: DragonVariant }
>;

/**
 * Color morph weights by egg type (all species).
 * Rainbow morphs are very rare outside Rainbow Eggs.
 */
export const VARIANT_WEIGHTS: Record<EggTypeId, Partial<Record<PetVariant, number>>> = {
  common: { classic: 100 },
  forest: { forest: 52, classic: 26, water: 12, golden: 8, rainbow: 2 },
  sky: { water: 48, classic: 28, forest: 10, golden: 11, rainbow: 3 },
  crystal: { classic: 28, water: 26, golden: 24, forest: 14, rainbow: 8 },
  rainbow: { classic: 16, forest: 16, water: 16, golden: 22, rainbow: 30 },
};

/** @deprecated Prefer VARIANT_WEIGHTS. */
export const DRAGON_VARIANT_WEIGHTS = VARIANT_WEIGHTS;

export function pickPetVariant(eggType: EggTypeId): PetVariant {
  const weights = VARIANT_WEIGHTS[eggType] ?? VARIANT_WEIGHTS.crystal!;
  const entries = Object.entries(weights) as [PetVariant, number][];
  const total = entries.reduce((sum, [, w]) => sum + w, 0);
  let roll = Math.random() * total;
  for (const [variant, weight] of entries) {
    roll -= weight;
    if (roll <= 0) return variant;
  }
  return entries[0]?.[0] ?? 'classic';
}

/** @deprecated Prefer pickPetVariant. */
export function pickDragonVariant(eggType: EggTypeId): DragonVariant {
  return pickPetVariant(eggType);
}

export function breedDef(speciesId: string, variant?: PetVariant): BreedDef | undefined {
  const table = BREED_VARIANTS[speciesId as SpeciesId];
  if (!table) return undefined;
  return table[variant ?? 'classic'];
}

export function petBreedLabel(speciesId: string, variant?: PetVariant): string {
  return breedDef(speciesId, variant)?.name ?? SPECIES[speciesId]?.name ?? speciesId;
}

export function petBreedPersonality(speciesId: string, variant?: PetVariant): string {
  return (
    breedDef(speciesId, variant)?.personality ??
    SPECIES[speciesId]?.personality ??
    'A sweet little friend'
  );
}

export type CodexEntry = {
  id: string;
  species: SpeciesId;
  variant: PetVariant;
  name: string;
  personality: string;
  /** Chance across a uniformly random egg type (0–100). */
  overallChance: number;
  /** Chance when hatching each egg type (0–100). */
  byEgg: { eggId: EggTypeId; eggName: string; chance: number }[];
  rarity: 'common' | 'uncommon' | 'rare' | 'ultra';
};

function chanceForBreed(eggId: EggTypeId, species: SpeciesId, variant: PetVariant): number {
  const egg = EGGS[eggId];
  if (!egg) return 0;
  if (!egg.species.includes(species)) return 0;
  const speciesChance = 1 / egg.species.length;
  const weights = VARIANT_WEIGHTS[eggId] ?? {};
  const total = Object.values(weights).reduce((s, w) => s + w, 0);
  if (!total) return 0;
  return speciesChance * ((weights[variant] ?? 0) / total) * 100;
}

/** Pet & color morph catalog, rarest first (lowest overall hatch chance). */
export function getPetCodex(): CodexEntry[] {
  const eggIds = Object.keys(EGGS) as EggTypeId[];
  const speciesIds = Object.keys(SPECIES) as SpeciesId[];
  const breeds: { species: SpeciesId; variant: PetVariant }[] = [];
  for (const species of speciesIds) {
    for (const variant of PET_VARIANTS) {
      breeds.push({ species, variant });
    }
  }

  const entries: CodexEntry[] = breeds.map(({ species, variant }) => {
    const byEgg = eggIds
      .map((eggId) => ({
        eggId,
        eggName: EGGS[eggId]!.name,
        chance: chanceForBreed(eggId, species, variant),
      }))
      .filter((e) => e.chance > 0);
    const overallChance =
      eggIds.reduce((sum, eggId) => sum + chanceForBreed(eggId, species, variant), 0) /
      eggIds.length;
    const def = BREED_VARIANTS[species]![variant]!;
    let rarity: CodexEntry['rarity'] = 'common';
    if (overallChance < 1.2) rarity = 'ultra';
    else if (overallChance < 3.5) rarity = 'rare';
    else if (overallChance < 10) rarity = 'uncommon';
    return {
      id: `${species}-${variant}`,
      species,
      variant,
      name: def.name,
      personality: def.personality,
      overallChance,
      byEgg,
      rarity,
    };
  });

  return entries.sort((a, b) => a.overallChance - b.overallChance);
}

export const EGGS: Record<string, EggDef> = {
  common: {
    id: 'common',
    name: 'Speckled Egg',
    price: 0,
    hatchMs: 30_000,
    tapsNeeded: 18,
    species: ['bunbun', 'puppup', 'kitkit'],
    colors: ['#f8e9d8', '#e8c9a8', '#d4a574'],
    description: 'A warm everyday egg. Perfect for beginners.',
  },
  forest: {
    id: 'forest',
    name: 'Moss Egg',
    price: 30,
    hatchMs: 90_000,
    tapsNeeded: 40,
    species: ['bunbun', 'fluffo', 'drago'],
    colors: ['#c8e6c9', '#81c784', '#4caf50'],
    description: 'Wrapped in soft moss. Forest friends inside.',
  },
  sky: {
    id: 'sky',
    name: 'Cloud Egg',
    price: 50,
    hatchMs: 120_000,
    tapsNeeded: 50,
    species: ['chirpy', 'kitkit', 'bunbun', 'drago'],
    colors: ['#e3f2fd', '#90caf9', '#64b5f6'],
    description: 'Light as air. Sky friends & water dragons love these.',
  },
  crystal: {
    id: 'crystal',
    name: 'Crystal Egg',
    price: 80,
    hatchMs: 180_000,
    tapsNeeded: 65,
    species: ['drago', 'fluffo', 'chirpy'],
    colors: ['#e1bee7', '#ce93d8', '#ab47bc'],
    description: 'Shimmers with rare magic.',
  },
  rainbow: {
    id: 'rainbow',
    name: 'Rainbow Egg',
    price: 100,
    hatchMs: 240_000,
    tapsNeeded: 80,
    species: ['bunbun', 'puppup', 'kitkit', 'chirpy', 'drago', 'fluffo'],
    colors: ['#ffecb3', '#ffab91', '#80deea'],
    description: 'Any species — best odds for Rainbow & Golden Dragos!',
  },
};

export const ROOMS: Record<
  string,
  { id: string; name: string; price: number; gradient: string; accent: string }
> = {
  meadow: {
    id: 'meadow',
    name: 'Sunny Meadow',
    price: 0,
    gradient: 'linear-gradient(180deg, #a8e6cf 0%, #dcedc8 45%, #ffe0b2 100%)',
    accent: '#7cb342',
  },
  beach: {
    id: 'beach',
    name: 'Sandy Shore',
    price: 100,
    gradient: 'linear-gradient(180deg, #81d4fa 0%, #ffe082 55%, #ffcc80 100%)',
    accent: '#029be5',
  },
  cozy: {
    id: 'cozy',
    name: 'Cozy Cottage',
    price: 150,
    gradient: 'linear-gradient(180deg, #ffccbc 0%, #ffe0b2 40%, #d7ccc8 100%)',
    accent: '#e64a19',
  },
  night: {
    id: 'night',
    name: 'Starry Night',
    price: 180,
    gradient: 'linear-gradient(180deg, #1a237e 0%, #3949ab 40%, #5c6bc0 70%, #7986cb 100%)',
    accent: '#ffd54f',
  },
  candy: {
    id: 'candy',
    name: 'Candy Land',
    price: 220,
    gradient: 'linear-gradient(180deg, #f8bbd0 0%, #e1bee7 40%, #b2ebf2 100%)',
    accent: '#ec407a',
  },
  bamboo: {
    id: 'bamboo',
    name: 'Bamboo Grove',
    price: 160,
    gradient: 'linear-gradient(180deg, #c8e6c9 0%, #a5d6a7 50%, #81c784 100%)',
    accent: '#2e7d32',
  },
};

export const SHOP_ITEMS: ShopItem[] = [
  {
    id: 'food_kibble',
    name: 'Kibble Bowl',
    category: 'food',
    price: 8,
    description: 'Raw groceries — cook in the kitchen (+25 hunger cooked)',
    icon: '🥣',
    effect: { hunger: 25 },
    stackable: true,
  },
  {
    id: 'food_berries',
    name: 'Berry Mix',
    category: 'food',
    price: 15,
    description: 'Raw — cook first (+35 hunger, +10 joy cooked)',
    icon: '🍓',
    effect: { hunger: 35, happiness: 10 },
    stackable: true,
  },
  {
    id: 'food_feast',
    name: 'Gourmet Feast',
    category: 'food',
    price: 30,
    description: 'Raw — oven cook (+50 hunger, +15 joy, +5 health)',
    icon: '🍱',
    effect: { hunger: 50, happiness: 15, health: 5 },
    stackable: true,
  },
  {
    id: 'food_treat',
    name: 'Sweet Treat',
    category: 'food',
    price: 12,
    description: 'Raw dough — bake it (+15 hunger, +25 joy)',
    icon: '🍪',
    effect: { hunger: 15, happiness: 25 },
    stackable: true,
  },
  {
    id: 'toy_ball',
    name: 'Bouncy Ball',
    category: 'toy',
    price: 20,
    description: '+30 happiness, -10 energy',
    icon: '🎾',
    effect: { happiness: 30, energy: -10 },
    stackable: true,
  },
  {
    id: 'toy_yarn',
    name: 'Yarn Ball',
    category: 'toy',
    price: 18,
    description: '+28 happiness, -8 energy',
    icon: '🧶',
    effect: { happiness: 28, energy: -8 },
    stackable: true,
  },
  {
    id: 'toy_flute',
    name: 'Tiny Flute',
    category: 'toy',
    price: 25,
    description: '+35 happiness, -5 energy',
    icon: '🪈',
    effect: { happiness: 35, energy: -5 },
    stackable: true,
  },
  {
    id: 'medicine_basic',
    name: 'Healing Tonic',
    category: 'medicine',
    price: 25,
    description: '+40 health',
    icon: '💊',
    effect: { health: 40 },
    stackable: true,
  },
  {
    id: 'medicine_elixir',
    name: 'Vitality Elixir',
    category: 'medicine',
    price: 50,
    description: '+70 health, +10 energy',
    icon: '🧪',
    effect: { health: 70, energy: 10 },
    stackable: true,
  },
  {
    id: 'tool_scooper',
    name: 'Poop Scooper',
    category: 'tool',
    price: 55,
    description: 'Required to scoop living-room messes',
    icon: '🧹',
    stackable: false,
  },
  {
    id: 'tool_towel',
    name: 'Fluffy Towel',
    category: 'tool',
    price: 45,
    description: 'Dry pets after a bath, or mop up splash puddles',
    icon: '🧺',
    stackable: false,
  },
  ...Object.values(FURNITURE).map(
    (f): ShopItem => ({
      id: `furn_${f.id}`,
      name: f.name,
      category: 'furniture',
      price: f.price,
      description: f.description,
      icon: f.icon,
      furnitureType: f.id,
      stackable: false,
    }),
  ),
  ...Object.values(ROOMS)
    .filter((r) => r.price > 0)
    .map(
      (r): ShopItem => ({
        id: `decor_${r.id}`,
        name: r.name,
        category: 'decor',
        price: r.price,
        description: 'Room background',
        icon: '🏠',
        roomId: r.id,
        stackable: false,
      }),
    ),
  ...Object.values(EGGS)
    .filter((e) => e.price > 0)
    .map(
      (e): ShopItem => ({
        id: `egg_${e.id}`,
        name: e.name,
        category: 'egg',
        price: e.price,
        description: e.description,
        icon: '🥚',
        eggType: e.id,
        stackable: false,
      }),
    ),
];

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first_hatch',
    name: 'First Friend',
    description: 'Hatch your first pet',
    icon: '🐣',
    reward: 30,
    check: (s) => s.stats.eggsHatched >= 1,
  },
  {
    id: 'hatch_3',
    name: 'Eggcellent',
    description: 'Hatch 3 eggs',
    icon: '🥚',
    reward: 50,
    check: (s) => s.stats.eggsHatched >= 3,
  },
  {
    id: 'hatch_10',
    name: 'Hatch Master',
    description: 'Hatch 10 eggs',
    icon: '✨',
    reward: 150,
    check: (s) => s.stats.eggsHatched >= 10,
  },
  {
    id: 'feed_10',
    name: 'Chef',
    description: 'Feed pets 10 times',
    icon: '🍽️',
    reward: 40,
    check: (s) => s.stats.totalFed >= 10,
  },
  {
    id: 'feed_50',
    name: 'Sous Chef',
    description: 'Feed pets 50 times',
    icon: '👨‍🍳',
    reward: 100,
    check: (s) => s.stats.totalFed >= 50,
  },
  {
    id: 'play_5',
    name: 'Player',
    description: 'Play 5 mini-games',
    icon: '🎮',
    reward: 40,
    check: (s) => s.stats.gamesPlayed >= 5,
  },
  {
    id: 'play_25',
    name: 'Arcade Ace',
    description: 'Play 25 mini-games',
    icon: '🕹️',
    reward: 120,
    check: (s) => s.stats.gamesPlayed >= 25,
  },
  {
    id: 'adult_1',
    name: 'Grown Up',
    description: 'Raise a pet to adult',
    icon: '🌟',
    reward: 80,
    check: (s) => s.stats.petsRaisedToAdult >= 1,
  },
  {
    id: 'adult_3',
    name: 'Proud Parent',
    description: 'Raise 3 pets to adult',
    icon: '🏆',
    reward: 200,
    check: (s) => s.stats.petsRaisedToAdult >= 3,
  },
  {
    id: 'bath_10',
    name: 'Squeaky Clean',
    description: 'Give 10 baths',
    icon: '🛁',
    reward: 40,
    check: (s) => s.stats.bathsGiven >= 10,
  },
  {
    id: 'coins_500',
    name: 'Saver',
    description: 'Earn 500 total coins',
    icon: '💰',
    reward: 50,
    check: (s) => s.stats.coinsEarned >= 500,
  },
  {
    id: 'coins_2000',
    name: 'Tycoon',
    description: 'Earn 2000 total coins',
    icon: '💎',
    reward: 150,
    check: (s) => s.stats.coinsEarned >= 2000,
  },
  {
    id: 'multi_pets',
    name: 'Menagerie',
    description: 'Own 3 pets at once',
    icon: '🐾',
    reward: 60,
    check: (s) => s.pets.length >= 3,
  },
  {
    id: 'daily_3',
    name: 'Habit',
    description: 'Claim 3-day reward streak',
    icon: '📅',
    reward: 50,
    check: (s) => s.daily.streak >= 3,
  },
  {
    id: 'daily_7',
    name: 'Dedicated',
    description: 'Claim 7-day reward streak',
    icon: '🔥',
    reward: 150,
    check: (s) => s.daily.streak >= 7,
  },
  {
    id: 'all_rooms',
    name: 'Interior Designer',
    description: 'Own every room',
    icon: '🎨',
    reward: 100,
    check: (s) => Object.keys(ROOMS).every((id) => s.ownedDecor.includes(id)),
  },
  {
    id: 'dragon_golden',
    name: 'Gilded Scales',
    description: 'Hatch a Golden Drago',
    icon: '✨',
    reward: 120,
    check: (s) => s.pets.some((p) => p.species === 'drago' && p.variant === 'golden'),
  },
  {
    id: 'dragon_rainbow',
    name: 'Prism Roar',
    description: 'Hatch a Rainbow Drago',
    icon: '🌈',
    reward: 250,
    check: (s) => s.pets.some((p) => p.species === 'drago' && p.variant === 'rainbow'),
  },
  {
    id: 'dragon_collector',
    name: 'Dragon Keeper',
    description: 'Own forest, water, and classic dragons',
    icon: '🐉',
    reward: 100,
    check: (s) => {
      const vars = new Set(
        s.pets.filter((p) => p.species === 'drago').map((p) => p.variant ?? 'classic'),
      );
      return vars.has('classic') && vars.has('forest') && vars.has('water');
    },
  },
];

export const PET_NAMES = [
  'Mochi',
  'Peaches',
  'Biscuit',
  'Clover',
  'Noodle',
  'Pip',
  'Sunny',
  'Maple',
  'Pudding',
  'Waffle',
  'Olive',
  'Bean',
  'Cookie',
  'Bubbles',
  'Ziggy',
  'Luna',
  'Pixel',
  'Honey',
  'Coco',
  'Sprinkle',
];

export function dayKey(date = new Date()): string {
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
}

export function createInitialState(): GameState {
  const now = Date.now();
  return {
    version: SAVE_VERSION,
    coins: 50,
    pets: [],
    eggs: [
      {
        id: crypto.randomUUID(),
        type: 'common',
        startedAt: now,
        hatchAt: now + EGGS.common.hatchMs,
        taps: 0,
        tapsNeeded: EGGS.common.tapsNeeded,
      },
    ],
    activePetId: null,
    messes: [],
    inventory: [
      { id: 'food_kibble', qty: 3 },
      { id: 'food_berries', qty: 1 },
      { id: 'toy_ball', qty: 1 },
      { id: 'medicine_basic', qty: 1 },
    ],
    ownedDecor: ['meadow'],
    ownedFurniture: [],
    placedFurniture: [],
    activeRoom: 'meadow',
    achievements: {},
    claimedAchievements: [],
    daily: { lastClaimDay: '', streak: 0 },
    soundEnabled: true,
    stats: {
      eggsHatched: 0,
      totalFed: 0,
      gamesPlayed: 0,
      coinsEarned: 50,
      petsRaisedToAdult: 0,
      bathsGiven: 0,
      medicineUsed: 0,
    },
    createdAt: now,
    lastTick: now,
    tutorialDone: false,
  };
}
