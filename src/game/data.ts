import type {
  AchievementDef,
  DragonVariant,
  EggDef,
  EggTypeId,
  FurnitureTypeId,
  GameState,
  ShopItem,
  SpeciesDef,
  SpeciesId,
} from './types';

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

export const STAGE_THRESHOLDS = {
  child: 40,
  adult: 120,
};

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

/** Dragon color morphs — classic is the default green Drago. */
export const DRAGON_VARIANTS: Record<
  DragonVariant,
  {
    id: DragonVariant;
    name: string;
    personality: string;
    colors: { primary: string; secondary: string; accent: string; blush: string };
  }
> = {
  classic: {
    id: 'classic',
    name: 'Drago',
    personality: 'Tiny dragon with a soft roar',
    colors: {
      primary: '#5fbf8a',
      secondary: '#c5edd4',
      accent: '#2d8a5a',
      blush: '#ff8fab',
    },
  },
  golden: {
    id: 'golden',
    name: 'Golden Drago',
    personality: 'A rare shimmering dragon of warm light',
    colors: {
      primary: '#e8c547',
      secondary: '#fff4c8',
      accent: '#c49212',
      blush: '#ff9aad',
    },
  },
  forest: {
    id: 'forest',
    name: 'Forest Drago',
    personality: 'Mossy woodland dragon who loves leafy shade',
    colors: {
      primary: '#4a9a4e',
      secondary: '#d8f0c8',
      accent: '#2e6b32',
      blush: '#ff8fab',
    },
  },
  water: {
    id: 'water',
    name: 'Water Drago',
    personality: 'Splashy river dragon with a gentle ripple roar',
    colors: {
      primary: '#4aa8d8',
      secondary: '#d4f0ff',
      accent: '#1e6fa0',
      blush: '#ff9aad',
    },
  },
  rainbow: {
    id: 'rainbow',
    name: 'Rainbow Drago',
    personality: 'Ultra-rare prism dragon — luck itself hatched',
    colors: {
      primary: '#7ec8e3',
      secondary: '#fff0f8',
      accent: '#9b59b6',
      blush: '#ff8fab',
    },
  },
};

/**
 * Weighted dragon morphs by egg type.
 * Rainbow dragons are very rare outside Rainbow Eggs.
 */
export const DRAGON_VARIANT_WEIGHTS: Record<EggTypeId, Partial<Record<DragonVariant, number>>> = {
  common: { classic: 100 },
  forest: { forest: 52, classic: 26, water: 12, golden: 8, rainbow: 2 },
  sky: { water: 48, classic: 28, forest: 10, golden: 11, rainbow: 3 },
  crystal: { classic: 28, water: 26, golden: 24, forest: 14, rainbow: 8 },
  rainbow: { classic: 16, forest: 16, water: 16, golden: 22, rainbow: 30 },
};

export function pickDragonVariant(eggType: EggTypeId): DragonVariant {
  const weights = DRAGON_VARIANT_WEIGHTS[eggType] ?? DRAGON_VARIANT_WEIGHTS.crystal!;
  const entries = Object.entries(weights) as [DragonVariant, number][];
  const total = entries.reduce((sum, [, w]) => sum + w, 0);
  let roll = Math.random() * total;
  for (const [variant, weight] of entries) {
    roll -= weight;
    if (roll <= 0) return variant;
  }
  return entries[0]?.[0] ?? 'classic';
}

export function petBreedLabel(speciesId: string, variant?: DragonVariant): string {
  if (speciesId === 'drago') {
    return DRAGON_VARIANTS[variant ?? 'classic']!.name;
  }
  return SPECIES[speciesId]?.name ?? speciesId;
}

export type CodexEntry = {
  id: string;
  species: SpeciesId;
  variant?: DragonVariant;
  name: string;
  personality: string;
  /** Chance across a uniformly random egg type (0–100). */
  overallChance: number;
  /** Chance when hatching each egg type (0–100). */
  byEgg: { eggId: EggTypeId; eggName: string; chance: number }[];
  rarity: 'common' | 'uncommon' | 'rare' | 'ultra';
};

function chanceForBreed(eggId: EggTypeId, species: SpeciesId, variant?: DragonVariant): number {
  const egg = EGGS[eggId];
  if (!egg) return 0;
  if (!egg.species.includes(species)) return 0;
  const speciesChance = 1 / egg.species.length;
  if (species !== 'drago') return speciesChance * 100;
  const weights = DRAGON_VARIANT_WEIGHTS[eggId] ?? {};
  const total = Object.values(weights).reduce((s, w) => s + w, 0);
  if (!total) return 0;
  const v = variant ?? 'classic';
  return speciesChance * ((weights[v] ?? 0) / total) * 100;
}

/** Pet & color morph catalog, rarest first (lowest overall hatch chance). */
export function getPetCodex(): CodexEntry[] {
  const eggIds = Object.keys(EGGS) as EggTypeId[];
  const breeds: { species: SpeciesId; variant?: DragonVariant }[] = [
    { species: 'bunbun' },
    { species: 'puppup' },
    { species: 'kitkit' },
    { species: 'chirpy' },
    { species: 'fluffo' },
    { species: 'drago', variant: 'classic' },
    { species: 'drago', variant: 'forest' },
    { species: 'drago', variant: 'water' },
    { species: 'drago', variant: 'golden' },
    { species: 'drago', variant: 'rainbow' },
  ];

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
    const name = petBreedLabel(species, variant);
    const personality =
      species === 'drago'
        ? DRAGON_VARIANTS[variant ?? 'classic']!.personality
        : SPECIES[species]!.personality;
    let rarity: CodexEntry['rarity'] = 'common';
    if (overallChance < 3) rarity = 'ultra';
    else if (overallChance < 6) rarity = 'rare';
    else if (overallChance < 14) rarity = 'uncommon';
    return {
      id: variant ? `${species}-${variant}` : species,
      species,
      variant,
      name,
      personality,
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
    price: 80,
    hatchMs: 90_000,
    tapsNeeded: 40,
    species: ['bunbun', 'fluffo', 'drago'],
    colors: ['#c8e6c9', '#81c784', '#4caf50'],
    description: 'Wrapped in soft moss. Forest friends inside.',
  },
  sky: {
    id: 'sky',
    name: 'Cloud Egg',
    price: 120,
    hatchMs: 120_000,
    tapsNeeded: 50,
    species: ['chirpy', 'kitkit', 'bunbun', 'drago'],
    colors: ['#e3f2fd', '#90caf9', '#64b5f6'],
    description: 'Light as air. Sky friends & water dragons love these.',
  },
  crystal: {
    id: 'crystal',
    name: 'Crystal Egg',
    price: 200,
    hatchMs: 180_000,
    tapsNeeded: 65,
    species: ['drago', 'fluffo', 'chirpy'],
    colors: ['#e1bee7', '#ce93d8', '#ab47bc'],
    description: 'Shimmers with rare magic.',
  },
  rainbow: {
    id: 'rainbow',
    name: 'Rainbow Egg',
    price: 350,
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
    description: '+25 hunger',
    icon: '🥣',
    effect: { hunger: 25 },
    stackable: true,
  },
  {
    id: 'food_berries',
    name: 'Berry Mix',
    category: 'food',
    price: 15,
    description: '+35 hunger, +10 happiness',
    icon: '🍓',
    effect: { hunger: 35, happiness: 10 },
    stackable: true,
  },
  {
    id: 'food_feast',
    name: 'Gourmet Feast',
    category: 'food',
    price: 30,
    description: '+50 hunger, +15 happiness, +5 health',
    icon: '🍱',
    effect: { hunger: 50, happiness: 15, health: 5 },
    stackable: true,
  },
  {
    id: 'food_treat',
    name: 'Sweet Treat',
    category: 'food',
    price: 12,
    description: '+15 hunger, +25 happiness',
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
