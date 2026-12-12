import {
  ACHIEVEMENTS,
  CAVITY_THRESHOLD,
  COOK_MS,
  DENTIST_COST,
  DOCTOR_COST,
  EGGS,
  DIRTY_THRESHOLD,
  FURNITURE,
  FURN_SCALE_MAX,
  FURN_SCALE_MIN,
  FURN_SCALE_STEP,
  HANDS_DIRTY_DOCTOR_MS,
  HANDS_DIRTY_SICK_MS,
  HUNGER_THOUGHT_THRESHOLD,
  MESS_HAPPINESS_DRAIN_PER_HOUR,
  NEED_DECAY_PER_HOUR,
  PET_NAMES,
  POOP_COOLDOWN_MS,
  POOP_THRESHOLD,
  RAW_FOOD_HAPPINESS_HIT,
  RAW_FOOD_HEALTH_HIT,
  ROOMS,
  SAD_COIN_DRAIN_PER_HOUR,
  SCOOPER_ID,
  SHAKE_DRY_MS,
  SHOP_ITEMS,
  SLIP_HAPPINESS_HIT,
  SLIP_HEALTH_HIT,
  STAGE_THRESHOLDS,
  TEETH_DECAY_PER_HOUR,
  TOWEL_ID,
  cookedFoodId,
  dayKey,
  isRawFoodId,
  petBreedLabel,
  pickPetVariant,
  rawFoodId,
  treasureForStreak,
} from './data';
import { loadGame, resetGame, saveGame } from './save';
import type {
  Egg,
  EggTypeId,
  FloorMess,
  FurnitureTypeId,
  GameState,
  Mood,
  NeedKey,
  Needs,
  Pet,
  SpeciesId,
  Stage,
} from './types';

export {
  DIRTY_THRESHOLD,
  HUNGER_THOUGHT_THRESHOLD,
  POOP_THRESHOLD,
  SCOOPER_ID,
  TOWEL_ID,
};

export type Toast = { id: string; message: string; kind?: 'info' | 'success' | 'warn' };
export type Listener = () => void;

function clamp(n: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, n));
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]!;
}

function randomName(used: string[]): string {
  const available = PET_NAMES.filter((n) => !used.includes(n));
  return available.length ? pick(available) : `Pet${Math.floor(Math.random() * 999)}`;
}

function defaultNeeds(): Needs {
  return {
    hunger: 80,
    happiness: 85,
    cleanliness: 90,
    energy: 90,
    health: 100,
  };
}

export class GameEngine {
  state: GameState;
  toasts: Toast[] = [];
  private listeners = new Set<Listener>();
  private saveTimer: number | null = null;
  private sadCoinAcc = 0;
  private lastSadToastAt = 0;
  private lastSlipAt = 0;
  private lastToastKey = '';
  private lastToastAt = 0;
  private sleepLockUntil = 0;
  private emitRaf = 0;

  constructor() {
    this.state = loadGame();
    this.applyOfflineDecay();
    this.checkAchievements(false);
    this.persist();
  }

  subscribe(fn: Listener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private emit(): void {
    // Coalesce rapid emits so toasts don't re-mount / re-animate 2–3×
    if (this.emitRaf) return;
    this.emitRaf = window.requestAnimationFrame(() => {
      this.emitRaf = 0;
      for (const fn of this.listeners) fn();
    });
  }

  private persist(): void {
    this.state.lastTick = Date.now();
    saveGame(this.state);
    if (this.saveTimer) window.clearTimeout(this.saveTimer);
    this.saveTimer = window.setTimeout(() => saveGame(this.state), 200);
  }

  private mutate(fn: () => void, toast?: string, kind: Toast['kind'] = 'info'): void {
    fn();
    this.checkAchievements(true);
    this.persist();
    if (toast) this.pushToast(toast, kind);
    else this.emit();
  }

  pushToast(message: string, kind: Toast['kind'] = 'info'): void {
    const now = Date.now();
    // Deduplicate identical alerts (stops triple action / tick spam)
    if (message === this.lastToastKey && now - this.lastToastAt < 4500) {
      return;
    }
    if (this.toasts.some((t) => t.message === message)) return;
    this.lastToastKey = message;
    this.lastToastAt = now;
    const id = crypto.randomUUID();
    this.toasts = [...this.toasts.slice(-2), { id, message, kind }];
    this.emit();
    window.setTimeout(() => {
      this.toasts = this.toasts.filter((t) => t.id !== id);
      this.emit();
    }, 2800);
  }

  getActivePet(): Pet | null {
    const { pets, activePetId } = this.state;
    if (!pets.length) return null;
    return pets.find((p) => p.id === activePetId) ?? pets[0] ?? null;
  }

  getMood(pet: Pet): Mood {
    if (pet.isSleeping) return 'sleeping';
    if (pet.needsDoctor || pet.needsDentist || pet.needs.health < 35) return 'sick';
    // Low energy → sleepy eyes & Z's (before they nap)
    if (pet.needs.energy < 38) return 'tired';
    // Bored / low joy → sad
    if (pet.needs.happiness < 42) return 'sad';
    const avg =
      (pet.needs.hunger +
        pet.needs.happiness +
        pet.needs.cleanliness +
        pet.needs.energy +
        pet.needs.health) /
      5;
    if (avg >= 85) return 'ecstatic';
    if (avg >= 65) return 'happy';
    if (avg >= 45) return 'okay';
    return 'sad';
  }

  private applyOfflineDecay(): void {
    const now = Date.now();
    const elapsedMs = Math.max(0, now - this.state.lastTick);
    const hours = elapsedMs / 3_600_000;
    if (hours <= 0) return;

    this.state.pets = this.state.pets.map((pet) => this.decayPet(pet, hours, now));
    // Simulate missed baths while away (at most a few messes)
    const steps = Math.min(6, Math.floor(elapsedMs / POOP_COOLDOWN_MS));
    for (let i = 0; i < steps; i++) {
      this.maybeSpawnMesses(now - (steps - i) * POOP_COOLDOWN_MS, false);
    }
    this.applySadCoinDrain(hours, now);
    this.state.lastTick = now;
  }

  private decayPet(pet: Pet, hours: number, now: number): Pet {
    if (pet.isSleeping && pet.sleepUntil && now >= pet.sleepUntil) {
      pet = {
        ...pet,
        isSleeping: false,
        sleepUntil: null,
        needs: {
          ...pet.needs,
          energy: clamp(pet.needs.energy + 55),
          happiness: clamp(pet.needs.happiness + 8),
        },
      };
    }

    let needs: Needs;
    if (pet.isSleeping) {
      // Sleeping: energy recovers, other needs decay slower
      const energyGain = 20 * hours;
      needs = {
        ...pet.needs,
        energy: clamp(pet.needs.energy + energyGain),
        hunger: clamp(pet.needs.hunger - NEED_DECAY_PER_HOUR.hunger! * hours * 0.4),
        happiness: clamp(pet.needs.happiness - NEED_DECAY_PER_HOUR.happiness! * hours * 0.3),
        cleanliness: clamp(
          pet.needs.cleanliness - NEED_DECAY_PER_HOUR.cleanliness! * hours * 0.2,
        ),
      };
    } else {
      needs = { ...pet.needs };
      (Object.keys(NEED_DECAY_PER_HOUR) as NeedKey[]).forEach((key) => {
        if (key === 'health') return;
        needs[key] = clamp(needs[key] - NEED_DECAY_PER_HOUR[key]! * hours);
      });

      // Health suffers when other needs are critically low
      let healthHit = 0;
      if (needs.hunger < 20) healthHit += 4 * hours;
      if (needs.happiness < 20) healthHit += 3 * hours;
      if (needs.cleanliness < 15) healthHit += 3 * hours;
      if (needs.energy < 10) healthHit += 2 * hours;
      needs.health = clamp(needs.health - healthHit);
    }

    // Floor messes make everyone miserable until scooped / mopped
    if (this.state.messes.length > 0) {
      const messPenalty =
        MESS_HAPPINESS_DRAIN_PER_HOUR * hours * Math.min(3, this.state.messes.length);
      needs = {
        ...needs,
        happiness: clamp(needs.happiness - messPenalty),
      };
    }

    // Wet pets get chilly and a bit grumpy until towelled
    let isWet = pet.isWet;
    let wetSince = pet.wetSince;
    if (isWet) {
      needs = {
        ...needs,
        happiness: clamp(needs.happiness - 6 * hours),
        energy: clamp(needs.energy - 4 * hours),
      };
    }

    // Boredom slide: when joy dips, they get sad faster without playtime
    if (!pet.isSleeping && needs.happiness < 58 && needs.happiness >= 42) {
      needs = {
        ...needs,
        happiness: clamp(needs.happiness - 5 * hours),
      };
    }

    let handsDirty = pet.handsDirty;
    let handsDirtySince = pet.handsDirtySince;
    let teethClean = clamp(pet.teethClean - TEETH_DECAY_PER_HOUR * hours);
    let hasCavities = pet.hasCavities;
    let needsDoctor = pet.needsDoctor;
    let needsDentist = pet.needsDentist;

    // Unwashed hands after toilet → germs → doctor
    if (handsDirty && handsDirtySince != null) {
      const dirtyFor = now - handsDirtySince;
      if (dirtyFor >= HANDS_DIRTY_SICK_MS) {
        needs = {
          ...needs,
          health: clamp(needs.health - 28 * hours - 0.35),
          happiness: clamp(needs.happiness - 8 * hours),
        };
      }
      if (!needsDoctor && (dirtyFor >= HANDS_DIRTY_DOCTOR_MS || needs.health < 40)) {
        needsDoctor = true;
        needs = {
          ...needs,
          health: clamp(Math.min(needs.health, 32)),
          happiness: clamp(needs.happiness - 10),
        };
      }
    }

    // Skipping tooth brushing → cavities → dentist
    if (!hasCavities && teethClean < CAVITY_THRESHOLD) {
      hasCavities = true;
    }
    if (hasCavities) {
      needs = {
        ...needs,
        health: clamp(needs.health - 10 * hours),
        happiness: clamp(needs.happiness - 4 * hours),
      };
      if (!needsDentist && (teethClean < 12 || needs.health < 38)) {
        needsDentist = true;
        needs = {
          ...needs,
          health: clamp(Math.min(needs.health, 30)),
        };
      }
    }

    return {
      ...pet,
      needs,
      handsDirty,
      handsDirtySince,
      teethClean,
      hasCavities,
      needsDoctor,
      needsDentist,
      isWet,
      wetSince,
    };
  }

  tick(): void {
    const now = Date.now();
    const dtHours = Math.max(0, (now - this.state.lastTick) / 3_600_000);
    // Apply micro-decay for live play (at least every ~1s when tab open)
    if (dtHours > 0.0002) {
      const prev = this.state.pets.map((p) => ({
        id: p.id,
        needsDoctor: p.needsDoctor,
        needsDentist: p.needsDentist,
        hasCavities: p.hasCavities,
      }));
      this.state.pets = this.state.pets.map((pet) => this.decayPet(pet, dtHours, now));
      for (const pet of this.state.pets) {
        const was = prev.find((p) => p.id === pet.id);
        if (!was) continue;
        if (!was.hasCavities && pet.hasCavities) {
          this.pushToast(`${pet.name} has cavities — brush or see a dentist!`, 'warn');
        }
        if (!was.needsDoctor && pet.needsDoctor) {
          this.pushToast(`${pet.name} got really sick — take them to the doctor!`, 'warn');
        }
        if (!was.needsDentist && pet.needsDentist) {
          this.pushToast(`${pet.name} needs the dentist now!`, 'warn');
        }
      }
      this.maybeSpawnMesses(now);
      this.maybeShakeWetPets(now);
      this.maybeSlipOnPuddles(now);
      this.applySadCoinDrain(dtHours, now);
      this.state.lastTick = now;
      this.autoHatchReadyEggs();
      this.checkAchievements(true);
      this.persist();
      this.emit();
    } else {
      this.autoHatchReadyEggs();
    }
  }

  /** Sad pets slowly drain your coins until you cheer them up. */
  private applySadCoinDrain(hours: number, now: number): void {
    const sadPets = this.state.pets.filter(
      (p) => !p.isSleeping && this.getMood(p) === 'sad',
    );
    if (!sadPets.length || hours <= 0) return;
    this.sadCoinAcc += sadPets.length * SAD_COIN_DRAIN_PER_HOUR * hours;
    if (this.sadCoinAcc < 1) return;
    const take = Math.min(Math.floor(this.sadCoinAcc), this.state.coins);
    if (take <= 0) {
      this.sadCoinAcc = Math.min(this.sadCoinAcc, 1);
      return;
    }
    this.sadCoinAcc -= take;
    this.state.coins -= take;
    if (now - this.lastSadToastAt > 18_000) {
      this.lastSadToastAt = now;
      const names = sadPets
        .slice(0, 2)
        .map((p) => p.name)
        .join(' & ');
      this.pushToast(
        `${names} ${sadPets.length > 1 ? 'are' : 'is'} sad — lost ${take}💰`,
        'warn',
      );
    }
  }

  /** Dirty pets who miss a bath long enough leave a mess on the floor. */
  private maybeSpawnMesses(now: number, toast = true): void {
    if (this.state.messes.length >= 8) return;
    for (const pet of this.state.pets) {
      if (pet.isSleeping) continue;
      if (pet.needs.cleanliness >= POOP_THRESHOLD) continue;
      if (now - (pet.lastPoopAt || 0) < POOP_COOLDOWN_MS) continue;
      // Chance scales with how filthy they are
      const filth = (POOP_THRESHOLD - pet.needs.cleanliness) / POOP_THRESHOLD;
      if (Math.random() > 0.08 + filth * 0.35) continue;

      const mess: FloorMess = {
        id: crypto.randomUUID(),
        petId: pet.id,
        x: 12 + Math.random() * 76,
        y: 18 + Math.random() * 64,
        createdAt: now,
        kind: 'poop',
      };
      this.state.messes.push(mess);
      pet.lastPoopAt = now;
      pet.needs = {
        ...pet.needs,
        cleanliness: clamp(pet.needs.cleanliness - 6),
        happiness: clamp(pet.needs.happiness - 10),
      };
      if (toast) this.pushToast(`${pet.name} left a mess on the floor!`, 'warn');
      if (this.state.messes.length >= 8) break;
    }
  }

  hasScooper(): boolean {
    return this.inventoryQty(SCOOPER_ID) > 0;
  }

  hasTowel(): boolean {
    return this.inventoryQty(TOWEL_ID) > 0;
  }

  waterMesses(): FloorMess[] {
    return this.state.messes.filter((m) => (m.kind ?? 'poop') === 'water');
  }

  poopMesses(): FloorMess[] {
    return this.state.messes.filter((m) => (m.kind ?? 'poop') === 'poop');
  }

  scoopMess(messId: string): boolean {
    const mess = this.state.messes.find((m) => m.id === messId);
    if (!mess) return false;
    if ((mess.kind ?? 'poop') === 'water') {
      return this.wipePuddle(messId);
    }
    if (!this.hasScooper()) {
      this.pushToast('You need a Poop Scooper from the shop!', 'warn');
      return false;
    }
    this.mutate(
      () => {
        this.state.messes = this.state.messes.filter((m) => m.id !== messId);
        // Slight relief after cleaning
        this.state.pets = this.state.pets.map((p) => ({
          ...p,
          needs: {
            ...p.needs,
            happiness: clamp(p.needs.happiness + 4),
          },
        }));
      },
      'Scooped it up! Floor looks better.',
      'success',
    );
    return true;
  }

  wipePuddle(messId: string): boolean {
    const mess = this.state.messes.find((m) => m.id === messId);
    if (!mess || (mess.kind ?? 'poop') !== 'water') return false;
    if (!this.hasTowel()) {
      this.pushToast('Grab a Fluffy Towel from the shop to mop puddles!', 'warn');
      return false;
    }
    this.mutate(
      () => {
        this.state.messes = this.state.messes.filter((m) => m.id !== messId);
        this.state.pets = this.state.pets.map((p) => ({
          ...p,
          needs: {
            ...p.needs,
            happiness: clamp(p.needs.happiness + 3),
          },
        }));
      },
      'Puddle mopped — much safer!',
      'success',
    );
    return true;
  }

  /** Dry a wet pet with a towel after a bath. */
  dryWithTowel(petId?: string): boolean {
    const pet = petId
      ? this.state.pets.find((p) => p.id === petId) ?? null
      : this.getActivePet();
    if (!pet) return false;
    if (!pet.isWet) {
      this.pushToast(`${pet.name} is already dry.`, 'info');
      return false;
    }
    if (!this.hasTowel()) {
      this.pushToast('You need a Fluffy Towel from the shop!', 'warn');
      return false;
    }
    this.mutate(
      () => {
        this.updatePet(pet.id, (p) =>
          this.addCarePoints(
            {
              ...this.applyNeeds(p, { happiness: 10, energy: 4 }),
              isWet: false,
              wetSince: null,
            },
            1,
          ),
        );
      },
      `${pet.name} is warm and fluffy again!`,
      'success',
    );
    return true;
  }

  /** Wet pets without a towel eventually shake — water everywhere. */
  private maybeShakeWetPets(now: number): void {
    for (const pet of this.state.pets) {
      if (!pet.isWet || pet.wetSince == null) continue;
      if (now - pet.wetSince < SHAKE_DRY_MS) continue;
      this.spawnWaterPuddles(pet, now, 3 + Math.floor(Math.random() * 2));
      pet.isWet = false;
      pet.wetSince = null;
      pet.needs = {
        ...pet.needs,
        cleanliness: clamp(pet.needs.cleanliness - 8),
        happiness: clamp(pet.needs.happiness - 6),
      };
      this.pushToast(
        `${pet.name} shook dry — water everywhere! Mop it up before someone slips!`,
        'warn',
      );
    }
  }

  private spawnWaterPuddles(pet: Pet, now: number, count: number): void {
    const room = 8 - this.state.messes.length;
    const n = Math.max(0, Math.min(count, room));
    for (let i = 0; i < n; i++) {
      this.state.messes.push({
        id: crypto.randomUUID(),
        petId: pet.id,
        x: 10 + Math.random() * 80,
        y: 16 + Math.random() * 68,
        createdAt: now,
        kind: 'water',
      });
    }
  }

  /** Uncleared puddles are a slip hazard. */
  private maybeSlipOnPuddles(now: number): void {
    const puddles = this.waterMesses();
    if (!puddles.length) return;
    if (now - this.lastSlipAt < 14_000) return;
    const chance = 0.18 + Math.min(3, puddles.length) * 0.12;
    if (Math.random() > chance) return;
    this.lastSlipAt = now;
    const victim =
      this.getActivePet() ??
      this.state.pets.find((p) => !p.isSleeping) ??
      this.state.pets[0];
    if (!victim) return;
    this.updatePet(victim.id, (p) => ({
      ...this.applyNeeds(p, {
        happiness: -SLIP_HAPPINESS_HIT,
        health: -SLIP_HEALTH_HIT,
        energy: -5,
      }),
    }));
    this.pushToast(`Someone slipped on a puddle! Mop the floor!`, 'warn');
  }

  isPetDirty(pet: Pet): boolean {
    return pet.needs.cleanliness < DIRTY_THRESHOLD;
  }

  isPetHungry(pet: Pet): boolean {
    return pet.needs.hunger < HUNGER_THOUGHT_THRESHOLD;
  }

  private autoHatchReadyEggs(): void {
    const now = Date.now();
    const ready = this.state.eggs.filter((e) => now >= e.hatchAt || e.taps >= e.tapsNeeded);
    // Don't auto-hatch — player taps hatch button; but mark ready via UI.
    // Keep eggs until player hatches.
    void ready;
  }

  eggProgress(egg: Egg): number {
    const now = Date.now();
    const timeProg = Math.min(1, (now - egg.startedAt) / (egg.hatchAt - egg.startedAt));
    const tapProg = egg.taps / egg.tapsNeeded;
    return Math.min(1, Math.max(timeProg, tapProg));
  }

  isEggReady(egg: Egg): boolean {
    return Date.now() >= egg.hatchAt || egg.taps >= egg.tapsNeeded;
  }

  tapEgg(eggId: string): void {
    this.mutate(() => {
      const egg = this.state.eggs.find((e) => e.id === eggId);
      if (!egg || this.isEggReady(egg)) return;
      egg.taps += 1;
      // Each tap shaves a bit of hatch time
      const shave = (egg.hatchAt - egg.startedAt) * 0.012;
      egg.hatchAt = Math.max(Date.now(), egg.hatchAt - shave);
    });
  }

  hatchEgg(eggId: string): Pet | null {
    let hatched: Pet | null = null;
    this.mutate(
      () => {
        const idx = this.state.eggs.findIndex((e) => e.id === eggId);
        if (idx < 0) return;
        const egg = this.state.eggs[idx]!;
        if (!this.isEggReady(egg)) return;

        const def = EGGS[egg.type]!;
        const species = pick(def.species) as SpeciesId;
        const variant = pickPetVariant(egg.type);
        const usedNames = this.state.pets.map((p) => p.name);
        const born = Date.now();
        const pet: Pet = {
          id: crypto.randomUUID(),
          name: randomName(usedNames),
          species,
          variant,
          stage: 'baby',
          bornAt: born,
          carePoints: 0,
          needs: defaultNeeds(),
          isSleeping: false,
          sleepUntil: null,
          lastFedAt: born,
          lastBathedAt: born,
          lastPoopAt: 0,
          handsDirty: false,
          handsDirtySince: null,
          teethClean: 92,
          hasCavities: false,
          needsDoctor: false,
          needsDentist: false,
          isWet: false,
          wetSince: null,
          eggType: egg.type,
        };
        this.state.eggs.splice(idx, 1);
        this.state.pets.push(pet);
        this.state.activePetId = pet.id;
        this.state.stats.eggsHatched += 1;
        hatched = pet;
      },
      undefined,
    );
    if (hatched) {
      const p = hatched as Pet;
      const breed = petBreedLabel(p.species, p.variant);
      this.pushToast(`${p.name} the ${breed} hatched!`, 'success');
    }
    return hatched;
  }

  setActivePet(petId: string): void {
    this.mutate(() => {
      if (this.state.pets.some((p) => p.id === petId)) {
        this.state.activePetId = petId;
      }
    });
  }

  renamePet(petId: string, name: string): void {
    const cleaned = name.trim().slice(0, 16);
    if (!cleaned) return;
    this.mutate(() => {
      const pet = this.state.pets.find((p) => p.id === petId);
      if (pet) pet.name = cleaned;
    }, `${cleaned} named!`, 'success');
  }

  private updatePet(petId: string, updater: (p: Pet) => Pet): void {
    this.state.pets = this.state.pets.map((p) => (p.id === petId ? updater(p) : p));
  }

  private addCarePoints(pet: Pet, amount: number): Pet {
    let carePoints = pet.carePoints + amount;
    let stage: Stage = pet.stage;
    let leveled = false;
    if (stage === 'baby' && carePoints >= STAGE_THRESHOLDS.child) {
      stage = 'child';
      leveled = true;
    }
    if (stage === 'child' && carePoints >= STAGE_THRESHOLDS.adult) {
      stage = 'adult';
      leveled = true;
      this.state.stats.petsRaisedToAdult += 1;
    }
    if (leveled) {
      queueMicrotask(() =>
        this.pushToast(`${pet.name} grew into a ${stage}!`, 'success'),
      );
    }
    return { ...pet, carePoints, stage };
  }

  private applyNeeds(pet: Pet, effect: Partial<Needs>): Pet {
    const needs = { ...pet.needs };
    (Object.keys(effect) as NeedKey[]).forEach((k) => {
      const delta = effect[k];
      if (typeof delta === 'number') needs[k] = clamp(needs[k] + delta);
    });
    return { ...pet, needs };
  }

  inventoryQty(itemId: string): number {
    return this.state.inventory.find((i) => i.id === itemId)?.qty ?? 0;
  }

  private consumeItem(itemId: string): boolean {
    const item = this.state.inventory.find((i) => i.id === itemId);
    if (!item || item.qty <= 0) return false;
    item.qty -= 1;
    if (item.qty <= 0) {
      this.state.inventory = this.state.inventory.filter((i) => i.id !== itemId);
    }
    return true;
  }

  private addItem(itemId: string, qty = 1): void {
    const existing = this.state.inventory.find((i) => i.id === itemId);
    if (existing) existing.qty += qty;
    else this.state.inventory.push({ id: itemId, qty });
  }

  /** Resolve shop def for cooked or raw grocery ids. */
  foodDef(itemId: string) {
    return SHOP_ITEMS.find((i) => i.id === cookedFoodId(itemId) && i.category === 'food');
  }

  useItem(itemId: string, petId?: string): boolean {
    const pet = petId
      ? this.state.pets.find((p) => p.id === petId) ?? null
      : this.getActivePet();
    if (!pet) return false;
    if (pet.isSleeping) {
      this.pushToast(`${pet.name} is sleeping…`, 'warn');
      return false;
    }
    if (this.inventoryQty(itemId) <= 0) {
      this.pushToast('None left — visit the shop!', 'warn');
      return false;
    }

    // Raw groceries from the fridge — make pets very sick
    if (isRawFoodId(itemId)) {
      const def = this.foodDef(itemId);
      if (!def) return false;
      this.mutate(
        () => {
          if (!this.consumeItem(itemId)) return;
          this.state.stats.totalFed += 1;
          this.state.activePetId = pet.id;
          this.updatePet(pet.id, (p) => ({
            ...this.applyNeeds(p, {
              hunger: Math.round((def.effect?.hunger ?? 10) * 0.35),
              happiness: -RAW_FOOD_HAPPINESS_HIT,
              health: -RAW_FOOD_HEALTH_HIT,
            }),
            lastFedAt: Date.now(),
            needsDoctor: true,
          }));
        },
        `${pet.name} ate raw ${def.name} and got really sick!`,
        'warn',
      );
      return true;
    }

    const def = SHOP_ITEMS.find((i) => i.id === itemId);
    if (!def || !def.effect) return false;

    this.mutate(
      () => {
        if (!this.consumeItem(itemId)) return;
        this.state.activePetId = pet.id;
        this.updatePet(pet.id, (p) => {
          let next = this.applyNeeds(p, def.effect!);
          if (def.category === 'food') {
            this.state.stats.totalFed += 1;
            next = { ...next, lastFedAt: Date.now() };
            next = this.addCarePoints(next, 2);
          } else if (def.category === 'toy') {
            next = this.addCarePoints(next, 2);
          } else if (def.category === 'medicine') {
            this.state.stats.medicineUsed += 1;
            next = this.addCarePoints(next, 1);
          }
          return next;
        });
      },
      def.category === 'food' ? `${pet.name} enjoyed the ${def.name}!` : `Used ${def.name}`,
      'success',
    );
    return true;
  }

  /** Fridge contents: raw groceries waiting to be cooked. */
  fridgeItems(): { id: string; qty: number; name: string; icon: string }[] {
    return this.state.inventory
      .filter((i) => isRawFoodId(i.id) && i.qty > 0)
      .map((i) => {
        const def = this.foodDef(i.id);
        return {
          id: i.id,
          qty: i.qty,
          name: def ? `Raw ${def.name}` : 'Raw food',
          icon: def?.icon ?? '🧊',
        };
      });
  }

  /** Cooked meals ready to serve. */
  cookedFoodItems(): { id: string; qty: number; name: string; icon: string }[] {
    return this.state.inventory
      .filter((i) => !isRawFoodId(i.id) && i.qty > 0 && this.foodDef(i.id))
      .map((i) => {
        const def = this.foodDef(i.id)!;
        return { id: i.id, qty: i.qty, name: def.name, icon: def.icon };
      });
  }

  /** Start baking a raw grocery in the oven. Returns finish timestamp or 0. */
  startCook(rawId: string): number {
    if (!isRawFoodId(rawId) || this.inventoryQty(rawId) <= 0) {
      this.pushToast('Nothing raw in the fridge for that!', 'warn');
      return 0;
    }
    if (this.cookingUntil > Date.now()) {
      this.pushToast('Oven is busy — wait a moment!', 'warn');
      return 0;
    }
    const def = this.foodDef(rawId);
    if (!def) return 0;
    if (!this.consumeItem(rawId)) return 0;
    this.cookingRawId = rawId;
    this.cookingUntil = Date.now() + COOK_MS;
    this.persist();
    this.emit();
    this.pushToast(`Baking ${def.name}…`, 'info');
    window.setTimeout(() => this.finishCook(), COOK_MS + 40);
    return this.cookingUntil;
  }

  private cookingUntil = 0;
  private cookingRawId: string | null = null;

  cookProgress(): number {
    if (!this.cookingUntil) return 0;
    const left = this.cookingUntil - Date.now();
    if (left <= 0) return 1;
    return Math.max(0, 1 - left / COOK_MS);
  }

  isOvenBusy(): boolean {
    return this.cookingUntil > Date.now();
  }

  private finishCook(): void {
    if (!this.cookingRawId || this.cookingUntil <= 0) return;
    if (Date.now() < this.cookingUntil - 20) return;
    const rawId = this.cookingRawId;
    const cooked = cookedFoodId(rawId);
    const def = this.foodDef(cooked);
    this.cookingRawId = null;
    this.cookingUntil = 0;
    this.mutate(() => {
      this.addItem(cooked, 1);
    }, def ? `${def.name} is ready!` : 'Food is cooked!', 'success');
  }

  bathe(petId?: string): boolean {
    const pet = petId
      ? this.state.pets.find((p) => p.id === petId) ?? null
      : this.getActivePet();
    if (!pet) return false;
    if (pet.isSleeping) {
      this.pushToast(`${pet.name} is sleeping…`, 'warn');
      return false;
    }
    const now = Date.now();
    this.mutate(
      () => {
        this.state.stats.bathsGiven += 1;
        this.updatePet(pet.id, (p) => ({
          ...this.applyNeeds(p, { cleanliness: 45, happiness: 8, energy: -5 }),
          lastBathedAt: now,
          isWet: true,
          wetSince: now,
        }));
      },
      this.hasTowel()
        ? `${pet.name} splashed in the tub! Dry them with a towel.`
        : `${pet.name} splashed in the tub! Get a towel — or they'll shake everywhere!`,
      'success',
    );
    return true;
  }

  /** Pet uses the bathroom toilet — hands get dirty afterward. */
  useToilet(petId?: string): boolean {
    const pet = petId
      ? this.state.pets.find((p) => p.id === petId) ?? null
      : this.getActivePet();
    if (!pet) return false;
    if (pet.isSleeping) {
      this.pushToast(`${pet.name} is sleeping…`, 'warn');
      return false;
    }
    this.mutate(
      () => {
        this.updatePet(pet.id, (p) =>
          this.addCarePoints(
            {
              ...this.applyNeeds(p, { happiness: 6, cleanliness: -4 }),
              handsDirty: true,
              handsDirtySince: Date.now(),
            },
            1,
          ),
        );
      },
      `${pet.name} finished — please wash your hands!`,
      'warn',
    );
    return true;
  }

  washHands(petId?: string): boolean {
    const pet = petId
      ? this.state.pets.find((p) => p.id === petId) ?? null
      : this.getActivePet();
    if (!pet) return false;
    if (pet.isSleeping) {
      this.pushToast(`${pet.name} is sleeping…`, 'warn');
      return false;
    }
    this.mutate(
      () => {
        this.updatePet(pet.id, (p) =>
          this.addCarePoints(
            {
              ...this.applyNeeds(p, { cleanliness: 12, happiness: 5, health: 4 }),
              handsDirty: false,
              handsDirtySince: null,
            },
            2,
          ),
        );
      },
      `${pet.name}'s paws are squeaky clean!`,
      'success',
    );
    return true;
  }

  brushTeeth(petId?: string): boolean {
    const pet = petId
      ? this.state.pets.find((p) => p.id === petId) ?? null
      : this.getActivePet();
    if (!pet) return false;
    if (pet.isSleeping) {
      this.pushToast(`${pet.name} is sleeping…`, 'warn');
      return false;
    }
    this.mutate(
      () => {
        this.updatePet(pet.id, (p) =>
          this.addCarePoints(
            {
              ...this.applyNeeds(p, {
                happiness: 6,
                health: p.hasCavities ? 2 : 5,
              }),
              teethClean: 100,
              // Cavities stay until the dentist fixes them
            },
            2,
          ),
        );
      },
      `${pet.name}'s smile sparkles!`,
      'success',
    );
    return true;
  }

  visitDoctor(petId?: string): boolean {
    const pet = petId
      ? this.state.pets.find((p) => p.id === petId) ?? null
      : this.getActivePet();
    if (!pet) return false;
    if (!pet.needsDoctor && pet.needs.health >= 50 && !pet.handsDirty) {
      this.pushToast(`${pet.name} feels fine — no doctor needed.`, 'info');
      return false;
    }
    if (this.state.coins < DOCTOR_COST) {
      this.pushToast(`Need ${DOCTOR_COST}💰 for the doctor.`, 'warn');
      return false;
    }
    this.mutate(
      () => {
        this.state.coins -= DOCTOR_COST;
        this.state.stats.medicineUsed += 1;
        this.updatePet(pet.id, (p) =>
          this.addCarePoints(
            {
              ...this.applyNeeds(p, { health: 55, happiness: 12 }),
              needsDoctor: false,
              handsDirty: false,
              handsDirtySince: null,
            },
            3,
          ),
        );
      },
      `Doctor visit — ${pet.name} is feeling better!`,
      'success',
    );
    return true;
  }

  visitDentist(petId?: string): boolean {
    const pet = petId
      ? this.state.pets.find((p) => p.id === petId) ?? null
      : this.getActivePet();
    if (!pet) return false;
    if (!pet.needsDentist && !pet.hasCavities) {
      this.pushToast(`${pet.name}'s teeth look fine.`, 'info');
      return false;
    }
    if (this.state.coins < DENTIST_COST) {
      this.pushToast(`Need ${DENTIST_COST}💰 for the dentist.`, 'warn');
      return false;
    }
    this.mutate(
      () => {
        this.state.coins -= DENTIST_COST;
        this.updatePet(pet.id, (p) =>
          this.addCarePoints(
            {
              ...this.applyNeeds(p, { health: 50, happiness: 14 }),
              needsDentist: false,
              hasCavities: false,
              teethClean: 100,
            },
            3,
          ),
        );
      },
      `Dentist visit — ${pet.name}'s teeth are fixed!`,
      'success',
    );
    return true;
  }

  putToSleep(): boolean {
    const now = Date.now();
    if (now < this.sleepLockUntil) return false;
    this.sleepLockUntil = now + 700;

    const pet = this.getActivePet();
    if (!pet) return false;
    if (pet.isSleeping) {
      this.mutate(() => {
        this.updatePet(pet.id, (p) => ({
          ...p,
          isSleeping: false,
          sleepUntil: null,
          needs: {
            ...p.needs,
            energy: clamp(p.needs.energy + 20),
          },
        }));
      }, `${pet.name} woke up!`);
      return true;
    }
    if (pet.needs.energy > 70) {
      this.pushToast(`${pet.name} isn't sleepy yet`, 'warn');
      return false;
    }
    this.mutate(
      () => {
        this.updatePet(pet.id, (p) =>
          this.addCarePoints(
            {
              ...p,
              isSleeping: true,
              sleepUntil: Date.now() + 45_000,
            },
            2,
          ),
        );
      },
      `${pet.name} is napping…`,
      'success',
    );
    return true;
  }

  buyItem(itemId: string): boolean {
    const def = SHOP_ITEMS.find((i) => i.id === itemId);
    if (!def) return false;
    if (this.state.coins < def.price) {
      this.pushToast('Not enough coins!', 'warn');
      return false;
    }

    if (def.category === 'decor' && def.roomId) {
      if (this.state.ownedDecor.includes(def.roomId)) {
        this.pushToast('Already owned!', 'warn');
        return false;
      }
      this.mutate(
        () => {
          this.state.coins -= def.price;
          this.state.ownedDecor.push(def.roomId!);
        },
        `Unlocked ${def.name}!`,
        'success',
      );
      return true;
    }

    if (def.category === 'furniture' && def.furnitureType) {
      const type = def.furnitureType;
      if (this.state.ownedFurniture.includes(type)) {
        this.pushToast('Already owned!', 'warn');
        return false;
      }
      const furn = FURNITURE[type]!;
      this.mutate(
        () => {
          this.state.coins -= def.price;
          this.state.ownedFurniture.push(type);
          this.state.placedFurniture.push({
            id: crypto.randomUUID(),
            type,
            x: furn.defaultX,
            y: furn.defaultY,
            // Couch seat faces into the room (backrest toward the near edge)
            rotation: 0,
            scale: 1,
          });
        },
        `Bought ${def.name}! Place it with Decorate.`,
        'success',
      );
      return true;
    }

    if (def.category === 'egg' && def.eggType) {
      this.mutate(
        () => {
          this.state.coins -= def.price;
          this.startEgg(def.eggType!);
        },
        `Bought ${def.name}!`,
        'success',
      );
      return true;
    }

    if (def.category === 'tool' && !def.stackable && this.inventoryQty(def.id) > 0) {
      this.pushToast('You already own that!', 'warn');
      return false;
    }

    this.mutate(
      () => {
        this.state.coins -= def.price;
        // Groceries arrive raw and go in the fridge until cooked
        if (def.category === 'food') this.addItem(rawFoodId(def.id), 1);
        else this.addItem(def.id, 1);
      },
      def.category === 'food'
        ? `Bought raw ${def.name} — cook it in the kitchen!`
        : `Bought ${def.name}`,
      'success',
    );
    return true;
  }

  startEgg(type: EggTypeId): void {
    const def = EGGS[type]!;
    const now = Date.now();
    this.state.eggs.push({
      id: crypto.randomUUID(),
      type,
      startedAt: now,
      hatchAt: now + def.hatchMs,
      taps: 0,
      tapsNeeded: def.tapsNeeded,
    });
  }

  setRoom(roomId: string): void {
    if (!this.state.ownedDecor.includes(roomId)) {
      this.pushToast('Unlock this room in the shop', 'warn');
      return;
    }
    this.mutate(() => {
      this.state.activeRoom = roomId;
    }, `Room: ${ROOMS[roomId]?.name ?? roomId}`);
  }

  moveFurniture(placedId: string, x: number, y: number): void {
    const piece = this.state.placedFurniture.find((p) => p.id === placedId);
    if (!piece) return;
    const nextX = clamp(x, 6, 94);
    const nextY = clamp(y, 8, 92);
    if (piece.x === nextX && piece.y === nextY) return;
    this.mutate(() => {
      piece.x = nextX;
      piece.y = nextY;
    });
  }

  rotateFurniture(placedId: string): void {
    const piece = this.state.placedFurniture.find((p) => p.id === placedId);
    if (!piece) return;
    this.mutate(() => {
      piece.rotation = ((piece.rotation ?? 0) + 90) % 360;
    });
  }

  scaleFurniture(placedId: string, delta: number): void {
    const piece = this.state.placedFurniture.find((p) => p.id === placedId);
    if (!piece) return;
    const step = delta >= 0 ? FURN_SCALE_STEP : -FURN_SCALE_STEP;
    const next = Math.round((Math.min(FURN_SCALE_MAX, Math.max(FURN_SCALE_MIN, (piece.scale ?? 1) + step)) + Number.EPSILON) * 100) / 100;
    if (next === (piece.scale ?? 1)) {
      this.pushToast(delta > 0 ? 'Already as big as it gets!' : 'Already tiny!', 'info');
      return;
    }
    this.mutate(() => {
      piece.scale = next;
    });
  }

  furnitureZone(type: FurnitureTypeId): 'wall' | 'floor' {
    return FURNITURE[type]?.zone ?? 'floor';
  }

  addCoins(amount: number, reason?: string): void {
    this.mutate(() => {
      this.state.coins += amount;
      this.state.stats.coinsEarned += amount;
    }, reason ? `+${amount} coins — ${reason}` : `+${amount} coins`, 'success');
  }

  recordGamePlayed(): void {
    this.state.stats.gamesPlayed += 1;
    this.checkAchievements(true);
    this.persist();
  }

  canClaimDaily(): boolean {
    return this.state.daily.lastClaimDay !== dayKey();
  }

  claimDaily(): number {
    if (!this.canClaimDaily()) {
      this.pushToast('Already claimed today!', 'warn');
      return 0;
    }
    const today = dayKey();
    const yesterday = dayKey(new Date(Date.now() - 86_400_000));
    let streak = this.state.daily.streak;
    if (this.state.daily.lastClaimDay === yesterday) streak += 1;
    else streak = 1;

    const treasure = treasureForStreak(streak);
    const streakBonus = Math.min(8 * Math.max(0, streak - 1), 40);
    const coins = treasure.coins + streakBonus;
    this.mutate(
      () => {
        this.state.daily = { lastClaimDay: today, streak };
        this.state.coins += coins;
        this.state.stats.coinsEarned += coins;
        for (const item of treasure.items) {
          this.addItem(item.id, item.qty);
        }
      },
      `${treasure.icon} ${treasure.name}! +${coins}💰`,
      'success',
    );
    return coins;
  }

  toggleSound(): void {
    this.mutate(() => {
      this.state.soundEnabled = !this.state.soundEnabled;
    });
  }

  finishTutorial(): void {
    this.mutate(() => {
      this.state.tutorialDone = true;
    });
  }

  private checkAchievements(award: boolean): void {
    let unlocked = 0;
    let rewardSum = 0;
    let firstName = '';
    for (const ach of ACHIEVEMENTS) {
      if (this.state.achievements[ach.id]) continue;
      if (ach.check(this.state)) {
        this.state.achievements[ach.id] = true;
        if (award && !this.state.claimedAchievements.includes(ach.id)) {
          this.state.claimedAchievements.push(ach.id);
          this.state.coins += ach.reward;
          this.state.stats.coinsEarned += ach.reward;
          unlocked += 1;
          rewardSum += ach.reward;
          if (!firstName) firstName = ach.name;
        }
      }
    }
    if (award && unlocked > 0) {
      if (unlocked === 1) {
        this.pushToast(`Achievement: ${firstName} (+${rewardSum}💰)`, 'success');
      } else {
        this.pushToast(`${unlocked} achievements! (+${rewardSum}💰)`, 'success');
      }
    }
  }

  reset(): void {
    this.state = resetGame();
    this.pushToast('Save reset — fresh start!', 'info');
    this.emit();
  }
}
