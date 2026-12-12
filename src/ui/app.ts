import { sfx } from '../audio/sounds';
import { renderEggSvg, renderPetSvg } from '../art/petSvg';
import {
  ACHIEVEMENTS,
  DAILY_TREASURES,
  DENTIST_COST,
  DOCTOR_COST,
  EGGS,
  FURNITURE,
  HUNGER_THOUGHTS,
  ROOMS,
  SHAKE_DRY_MS,
  SHOP_ITEMS,
  STAGE_THRESHOLDS,
  cookedFoodId,
  getPetCodex,
  isRawFoodId,
  petBreedLabel,
  petBreedPersonality,
  treasureForStreak,
} from '../game/data';
import type { GameEngine } from '../game/engine';
import type { Egg, MessKind, Mood, PanelId, Pet, PlacedFurniture, ShopItem } from '../game/types';
import { MINI_GAMES, mountMiniGame, type MiniGameId } from '../minigames/games';

type WalkState = { x: number; y: number; vx: number; facing: 1 | -1; bob: number };

type BathOverlay = 'none' | 'sink-menu' | 'wash-hands' | 'brush-teeth' | 'toilet';
type WashPhase = 'soap' | 'scrub' | 'rinse' | 'dry' | 'done';
type ToiletPhase = 'sit' | 'going' | 'prompt';
type BrushPhase = 'paste' | 'brush' | 'done';
type FeedOverlay = 'none' | 'pick' | 'aim' | 'eating';

const NEED_META: { key: keyof Pet['needs']; label: string; icon: string }[] = [
  { key: 'hunger', label: 'Hunger', icon: '🍽️' },
  { key: 'happiness', label: 'Joy', icon: '💖' },
  { key: 'cleanliness', label: 'Clean', icon: '✨' },
  { key: 'energy', label: 'Energy', icon: '⚡' },
  { key: 'health', label: 'Health', icon: '💚' },
];

function esc(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatRemaining(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return m > 0 ? `${m}:${String(r).padStart(2, '0')}` : `${r}s`;
}

export class App {
  private panel: PanelId = 'home';
  private shopTab: ShopItem['category'] | 'all' = 'food';
  private activeGame: MiniGameId | null = null;
  private cleanupGame: (() => void) | null = null;
  private root: HTMLElement;
  private game: GameEngine;
  private petWalk = new Map<string, WalkState>();
  private walkRaf = 0;
  private bathOverlay: BathOverlay = 'none';
  private washPhase: WashPhase = 'soap';
  private washProgress = 0;
  private soapApplied = false;
  private tapOn = false;
  private toiletPhase: ToiletPhase = 'sit';
  private toiletPetId: string | null = null;
  private toiletTimer = 0;
  private brushPhase: BrushPhase = 'paste';
  private brushProgress = 0;
  private pasteApplied = false;
  private decorateMode = false;
  private dragFurnId: string | null = null;
  private selectedFurnId: string | null = null;
  private splashUntil = 0;
  private shakingPetId: string | null = null;
  private lastWetSnapshot = new Map<string, boolean>();
  private lastActionKey = '';
  private lastActionAt = 0;
  private lastToastHtml = '';
  private cookTimer = 0;
  private feedOverlay: FeedOverlay = 'none';
  private feedItemId: string | null = null;
  private feedPetId: string | null = null;
  private feedCursor = { x: 0, y: 0 };
  private feedEatTimer = 0;

  constructor(root: HTMLElement, game: GameEngine) {
    this.root = root;
    this.game = game;
    this.game.subscribe(() => {
      // Keep feed aiming / eating overlay mounted across toast updates
      if (this.feedOverlay !== 'none') {
        this.patchChrome();
        return;
      }
      // Avoid wiping in-progress mini-games on toast/coin updates
      if (this.activeGame && this.panel === 'games') {
        this.patchChrome();
        return;
      }
      // Keep living-room walkers mounted; only refresh overlays/chrome
      if (this.panel === 'home' && this.root.querySelector('.living-room')) {
        this.patchChrome();
        if (!this.dragFurnId) this.patchLivingRoom();
        return;
      }
      // Keep bathroom mini-games mounted
      if (this.panel === 'bathroom' && this.bathOverlay !== 'none') {
        this.patchChrome();
        this.patchBathroomHud();
        return;
      }
      if (this.panel === 'bathroom') {
        this.patchChrome();
        this.patchBathroomHud();
        this.detectShakeFx();
        return;
      }
      if (this.panel === 'kitchen') {
        this.patchChrome();
        this.patchKitchenHud();
        return;
      }
      // Pet Book (and other static scroll panels) — don't remount or scroll jumps to top
      if (this.panel === 'book') {
        this.patchChrome();
        this.patchBookOwned();
        return;
      }
      // Shop / care / list panels: tick/toast remounts were yanking scroll back to top
      if (
        this.panel === 'shop' ||
        this.panel === 'care' ||
        this.panel === 'eggs' ||
        this.panel === 'pets' ||
        this.panel === 'room' ||
        this.panel === 'daily' ||
        this.panel === 'achievements' ||
        (this.panel === 'games' && !this.activeGame)
      ) {
        this.patchChrome();
        return;
      }
      this.render();
    });
    this.root.addEventListener('click', (e) => this.onClick(e));
    this.root.addEventListener('pointerdown', (e) => this.onPointer(e));
    this.root.addEventListener('pointermove', (e) => this.onBathPointerMove(e));
    this.root.addEventListener('pointermove', (e) => this.onFeedPointerMove(e));
    this.root.addEventListener('pointermove', (e) => this.onFurnPointerMove(e));
    this.root.addEventListener('pointerup', (e) => this.onFurnPointerUp(e));
    this.root.addEventListener('pointercancel', (e) => this.onFurnPointerUp(e));
    window.setInterval(() => this.game.tick(), 1000);
    this.render();
  }

  private isFeedableItem(itemId: string): boolean {
    if (isRawFoodId(itemId)) return !!this.game.foodDef(itemId);
    const def = SHOP_ITEMS.find((i) => i.id === itemId);
    return def?.category === 'food';
  }

  private feedItemMeta(): { name: string; icon: string } | null {
    if (!this.feedItemId) return null;
    const cooked = cookedFoodId(this.feedItemId);
    const def = SHOP_ITEMS.find((i) => i.id === cooked);
    if (!def) return null;
    return {
      name: isRawFoodId(this.feedItemId) ? `Raw ${def.name}` : def.name,
      icon: def.icon,
    };
  }

  private resetFeedFlow() {
    if (this.feedEatTimer) {
      window.clearTimeout(this.feedEatTimer);
      this.feedEatTimer = 0;
    }
    this.feedOverlay = 'none';
    this.feedItemId = null;
    this.feedPetId = null;
  }

  private beginFeedPick(itemId: string) {
    this.resetFeedFlow();
    this.feedItemId = itemId;
    this.feedOverlay = 'pick';
    this.render();
  }

  private onFeedPointerMove(e: Event) {
    if (this.feedOverlay !== 'aim' && this.feedOverlay !== 'eating') return;
    const pe = e as PointerEvent;
    this.feedCursor = { x: pe.clientX, y: pe.clientY };
    const cursor = this.root.querySelector('#feed-cursor') as HTMLElement | null;
    if (cursor) {
      cursor.style.left = `${pe.clientX}px`;
      cursor.style.top = `${pe.clientY}px`;
      cursor.classList.remove('hidden');
    }
  }

  private deliverFeed() {
    if (this.feedOverlay !== 'aim' || !this.feedItemId || !this.feedPetId) return;
    const itemId = this.feedItemId;
    const petId = this.feedPetId;
    // Mark eating first so toast emits don't remount and kill the particles
    this.feedOverlay = 'eating';
    if (!this.game.useItem(itemId, petId)) {
      this.feedOverlay = 'aim';
      this.render();
      return;
    }
    sfx.feed(this.sound());
    this.render();
    this.feedEatTimer = window.setTimeout(() => {
      this.resetFeedFlow();
      this.render();
    }, 1400);
  }

  private patchChrome(): void {
    const coin = this.root.querySelector('.coin-chip');
    if (coin) coin.textContent = `${this.game.state.coins} 💰`;
    const toasts = this.root.querySelector('.toasts');
    if (toasts) {
      const html = this.game.toasts
        .map(
          (t) =>
            `<div class="toast ${t.kind ?? 'info'}" data-toast-id="${t.id}">${esc(t.message)}</div>`,
        )
        .join('');
      // Only rewrite when the toast set changes — avoids toastIn replaying 2–3×
      if (html !== this.lastToastHtml) {
        const prevIds = new Set(
          Array.from(toasts.querySelectorAll('[data-toast-id]')).map(
            (el) => (el as HTMLElement).dataset.toastId!,
          ),
        );
        toasts.innerHTML = html;
        this.lastToastHtml = html;
        toasts.querySelectorAll('[data-toast-id]').forEach((el) => {
          const id = (el as HTMLElement).dataset.toastId!;
          if (prevIds.has(id)) el.classList.add('no-anim');
        });
      }
    }
  }

  private sound() {
    return this.game.state.soundEnabled;
  }

  private onPointer(e: Event) {
    const ctrl = (e.target as HTMLElement).closest('[data-action^="furn-"]') as HTMLElement | null;
    if (ctrl) {
      e.stopPropagation();
      return; // click handler owns rotate/size — never start a drag
    }
    const furn = (e.target as HTMLElement).closest('[data-furn-id]') as HTMLElement | null;
    if (furn && this.decorateMode) {
      this.selectedFurnId = furn.dataset.furnId ?? null;
      this.patchDecorateToolbar();
      e.preventDefault();
      this.dragFurnId = furn.dataset.furnId ?? null;
      furn.setPointerCapture?.((e as PointerEvent).pointerId);
      return;
    }
    const scrub = (e.target as HTMLElement).closest('[data-action="scrub-hands"]') as HTMLElement | null;
    if (
      scrub &&
      this.bathOverlay === 'wash-hands' &&
      (this.washPhase === 'scrub' || this.washPhase === 'rinse')
    ) {
      this.scrubHands(8);
      return;
    }
    const brush = (e.target as HTMLElement).closest('[data-action="scrub-teeth"]') as HTMLElement | null;
    if (brush && this.bathOverlay === 'brush-teeth' && this.brushPhase === 'brush') {
      this.scrubTeeth(10);
      return;
    }
    const t = (e.target as HTMLElement).closest('[data-egg-tap]') as HTMLElement | null;
    if (!t) return;
    const id = t.dataset.eggTap!;
    this.game.tapEgg(id);
    sfx.tap(this.sound());
    t.classList.add('tapped');
    window.setTimeout(() => t.classList.remove('tapped'), 150);
  }

  private onBathPointerMove(e: Event) {
    const pe = e as PointerEvent;
    if (pe.buttons === 0) return;
    const scrub = (pe.target as HTMLElement).closest('[data-action="scrub-hands"]');
    if (
      scrub &&
      this.bathOverlay === 'wash-hands' &&
      (this.washPhase === 'scrub' || this.washPhase === 'rinse')
    ) {
      this.scrubHands(1.6);
      return;
    }
    const brush = (pe.target as HTMLElement).closest('[data-action="scrub-teeth"]');
    if (brush && this.bathOverlay === 'brush-teeth' && this.brushPhase === 'brush') {
      this.scrubTeeth(1.8);
    }
  }

  private onFurnPointerMove(e: Event) {
    if (!this.decorateMode || !this.dragFurnId) return;
    const pe = e as PointerEvent;
    const piece = this.game.state.placedFurniture.find((p) => p.id === this.dragFurnId);
    if (!piece) return;
    const zone = this.game.furnitureZone(piece.type);
    const host = this.root.querySelector(
      zone === 'wall' ? '.living-wall' : '.living-floor',
    ) as HTMLElement | null;
    if (!host) return;
    const rect = host.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const x = ((pe.clientX - rect.left) / rect.width) * 100;
    const y = ((pe.clientY - rect.top) / rect.height) * 100;
    const el = this.root.querySelector(
      `[data-furn-id="${this.dragFurnId}"]`,
    ) as HTMLElement | null;
    if (el) {
      el.style.left = `${Math.max(6, Math.min(94, x))}%`;
      el.style.top = `${Math.max(8, Math.min(92, y))}%`;
    }
  }

  private onFurnPointerUp(e: Event) {
    if (!this.decorateMode || !this.dragFurnId) return;
    const pe = e as PointerEvent;
    const piece = this.game.state.placedFurniture.find((p) => p.id === this.dragFurnId);
    const id = this.dragFurnId;
    this.dragFurnId = null;
    if (!piece) return;
    const zone = this.game.furnitureZone(piece.type);
    const host = this.root.querySelector(
      zone === 'wall' ? '.living-wall' : '.living-floor',
    ) as HTMLElement | null;
    if (!host) return;
    const rect = host.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const x = ((pe.clientX - rect.left) / rect.width) * 100;
    const y = ((pe.clientY - rect.top) / rect.height) * 100;
    this.game.moveFurniture(id, x, y);
    sfx.click(this.sound());
  }

  private scrubHands(amount: number) {
    if (this.washPhase === 'scrub') {
      if (!this.soapApplied) return;
      this.washProgress = Math.min(100, this.washProgress + amount);
      this.patchBathroomHud();
      if (this.washProgress >= 100) {
        this.washPhase = 'rinse';
        this.washProgress = 0;
        this.tapOn = false;
        this.render();
      }
      return;
    }
    if (this.washPhase === 'rinse') {
      if (!this.tapOn) return;
      this.washProgress = Math.min(100, this.washProgress + amount);
      this.patchBathroomHud();
      if (this.washProgress >= 100) {
        this.washPhase = 'dry';
        this.washProgress = 100;
        this.render();
      }
    }
  }

  private scrubTeeth(amount: number) {
    if (!this.pasteApplied) return;
    this.brushProgress = Math.min(100, this.brushProgress + amount);
    this.patchBathroomHud();
    if (this.brushProgress >= 100 && this.brushPhase === 'brush') {
      this.brushPhase = 'done';
      if (this.game.brushTeeth()) sfx.clean(this.sound());
      window.setTimeout(() => {
        this.resetBrushGame();
        this.bathOverlay = 'none';
        this.render();
      }, 700);
    }
  }

  private resetWashGame() {
    this.washPhase = 'soap';
    this.washProgress = 0;
    this.soapApplied = false;
    this.tapOn = false;
  }

  private resetToiletScene() {
    if (this.toiletTimer) {
      window.clearTimeout(this.toiletTimer);
      this.toiletTimer = 0;
    }
    this.toiletPhase = 'sit';
    this.toiletPetId = null;
  }

  private startToiletScene(petId: string) {
    this.resetToiletScene();
    this.toiletPetId = petId;
    this.toiletPhase = 'sit';
    this.bathOverlay = 'toilet';
    this.render();
    this.toiletTimer = window.setTimeout(() => {
      if (this.bathOverlay !== 'toilet' || this.toiletPhase !== 'sit') return;
      this.toiletPhase = 'going';
      this.render();
    }, 1400);
  }

  private resetBrushGame() {
    this.brushPhase = 'paste';
    this.brushProgress = 0;
    this.pasteApplied = false;
  }

  private resetBathroomOverlay() {
    this.bathOverlay = 'none';
    this.resetWashGame();
    this.resetBrushGame();
    this.resetToiletScene();
  }

  private onClick(e: Event) {
    const el = (e.target as HTMLElement).closest('[data-action]') as HTMLElement | null;
    if (!el) return;
    e.stopPropagation();
    const action = el.dataset.action!;
    const id = el.dataset.id;
    // Guard against double/triple listeners (e.g. HMR) or bounce taps
    const actionKey = `${action}:${id ?? ''}:${el.dataset.panel ?? ''}:${el.dataset.tab ?? ''}`;
    const now = Date.now();
    if (
      action !== 'scrub-hands' &&
      action !== 'scrub-teeth' &&
      actionKey === this.lastActionKey &&
      now - this.lastActionAt < 450
    ) {
      return;
    }
    this.lastActionKey = actionKey;
    this.lastActionAt = now;

    switch (action) {
      case 'nav':
        sfx.click(this.sound());
        this.closeGame();
        this.resetBathroomOverlay();
        this.resetFeedFlow();
        this.decorateMode = false;
        this.dragFurnId = null;
        this.panel = el.dataset.panel as PanelId;
        this.render();
        break;
      case 'hatch':
        if (id) {
          const pet = this.game.hatchEgg(id);
          if (pet) {
            sfx.hatch(this.sound());
            this.panel = 'home';
            this.render();
          }
        }
        break;
      case 'select-pet':
        if (id) {
          sfx.click(this.sound());
          this.game.setActivePet(id);
          if (this.panel !== 'bathroom') this.panel = 'home';
          else this.render();
        }
        break;
      case 'use-item':
        if (!id) break;
        if (this.isFeedableItem(id)) {
          sfx.click(this.sound());
          this.beginFeedPick(id);
          break;
        }
        if (this.game.useItem(id)) {
          const item = SHOP_ITEMS.find((i) => i.id === id);
          if (item?.category === 'toy') sfx.play(this.sound());
          else sfx.click(this.sound());
          if (this.panel === 'care' || this.panel === 'kitchen' || this.panel === 'pets') {
            this.render();
          }
        }
        break;
      case 'feed-pick-pet':
        if (id && this.feedOverlay === 'pick' && this.feedItemId) {
          const pet = this.game.state.pets.find((p) => p.id === id);
          if (!pet || pet.isSleeping) {
            this.game.pushToast(
              pet ? `${pet.name} is sleeping…` : 'Pet not found',
              'warn',
            );
            break;
          }
          sfx.click(this.sound());
          this.feedPetId = pet.id;
          this.game.setActivePet(pet.id);
          this.feedOverlay = 'aim';
          this.feedCursor = {
            x: window.innerWidth / 2,
            y: window.innerHeight * 0.35,
          };
          this.render();
        }
        break;
      case 'feed-mouth':
        this.deliverFeed();
        break;
      case 'feed-cancel':
        sfx.click(this.sound());
        this.resetFeedFlow();
        this.render();
        break;
      case 'bathe':
        sfx.click(this.sound());
        this.resetBathroomOverlay();
        this.panel = 'bathroom';
        this.render();
        break;
      case 'tub-bath':
        if (id && this.game.bathe(id)) {
          sfx.clean(this.sound());
          this.splashUntil = Date.now() + 1600;
          this.lastWetSnapshot.set(id, true);
          this.render();
          window.setTimeout(() => {
            if (Date.now() >= this.splashUntil) {
              this.root.querySelector('.bath-prop.tub')?.classList.remove('splashing');
            }
          }, 1700);
        }
        break;
      case 'dry-towel':
        if (id && this.game.dryWithTowel(id)) {
          sfx.clean(this.sound());
          this.lastWetSnapshot.set(id, false);
          this.render();
        }
        break;
      case 'wipe':
        if (id && this.game.wipePuddle(id)) sfx.scoop(this.sound());
        break;
      case 'toilet':
        if (id) {
          const pet = this.game.state.pets.find((p) => p.id === id) ?? this.game.getActivePet();
          if (!pet || pet.isSleeping) {
            this.game.useToilet(id); // toast for sleeping / missing
            break;
          }
          sfx.click(this.sound());
          this.startToiletScene(pet.id);
        }
        break;
      case 'toilet-finish':
        if (this.bathOverlay === 'toilet' && this.toiletPhase === 'going' && this.toiletPetId) {
          if (this.game.useToilet(this.toiletPetId)) {
            sfx.click(this.sound());
            this.toiletPhase = 'prompt';
            this.render();
          }
        }
        break;
      case 'toilet-wash':
        sfx.click(this.sound());
        this.resetWashGame();
        this.bathOverlay = 'wash-hands';
        this.render();
        break;
      case 'sink':
        sfx.click(this.sound());
        this.bathOverlay = 'sink-menu';
        this.render();
        break;
      case 'sink-close':
        sfx.click(this.sound());
        this.resetBathroomOverlay();
        this.render();
        break;
      case 'sink-wash':
        sfx.click(this.sound());
        this.resetWashGame();
        this.bathOverlay = 'wash-hands';
        this.render();
        break;
      case 'sink-brush':
        sfx.click(this.sound());
        this.resetBrushGame();
        this.bathOverlay = 'brush-teeth';
        this.render();
        break;
      case 'apply-soap':
        if (this.bathOverlay === 'wash-hands' && this.washPhase === 'soap') {
          sfx.click(this.sound());
          this.soapApplied = true;
          this.washPhase = 'scrub';
          this.washProgress = 0;
          this.render();
        }
        break;
      case 'toggle-tap':
        if (this.bathOverlay === 'wash-hands' && this.washPhase === 'rinse') {
          sfx.click(this.sound());
          this.tapOn = !this.tapOn;
          this.render();
        }
        break;
      case 'dry-paws':
        if (this.bathOverlay === 'wash-hands' && this.washPhase === 'dry') {
          if (this.game.washHands()) sfx.clean(this.sound());
          this.washPhase = 'done';
          this.render();
          window.setTimeout(() => {
            this.resetWashGame();
            this.bathOverlay = 'none';
            this.render();
          }, 900);
        }
        break;
      case 'apply-paste':
        if (this.bathOverlay === 'brush-teeth' && this.brushPhase === 'paste') {
          sfx.click(this.sound());
          this.pasteApplied = true;
          this.brushPhase = 'brush';
          this.render();
        }
        break;
      case 'visit-doctor':
        if (this.game.visitDoctor(id)) sfx.reward(this.sound());
        break;
      case 'visit-dentist':
        if (this.game.visitDentist(id)) sfx.reward(this.sound());
        break;
      case 'sleep':
        if (this.game.putToSleep()) sfx.sleep(this.sound());
        break;
      case 'scoop':
        if (this.decorateMode) break;
        if (id && this.game.scoopMess(id)) sfx.scoop(this.sound());
        break;
      case 'decorate-toggle':
        sfx.click(this.sound());
        this.decorateMode = !this.decorateMode;
        this.dragFurnId = null;
        this.selectedFurnId = this.decorateMode
          ? (this.game.state.placedFurniture[0]?.id ?? null)
          : null;
        if (this.decorateMode && this.walkRaf) {
          window.cancelAnimationFrame(this.walkRaf);
          this.walkRaf = 0;
        }
        this.render();
        break;
      case 'furn-select':
        if (id && this.decorateMode) {
          sfx.click(this.sound());
          this.selectedFurnId = id;
          this.patchDecorateToolbar();
          this.patchLivingRoom();
        }
        break;
      case 'furn-rotate':
        if (id || this.selectedFurnId) {
          const fid = id ?? this.selectedFurnId!;
          sfx.click(this.sound());
          this.selectedFurnId = fid;
          this.game.rotateFurniture(fid);
          this.applyFurnTransform(fid);
        }
        break;
      case 'furn-grow':
        if (id || this.selectedFurnId) {
          const fid = id ?? this.selectedFurnId!;
          sfx.click(this.sound());
          this.selectedFurnId = fid;
          this.game.scaleFurniture(fid, 1);
          this.applyFurnTransform(fid);
        }
        break;
      case 'furn-shrink':
        if (id || this.selectedFurnId) {
          const fid = id ?? this.selectedFurnId!;
          sfx.click(this.sound());
          this.selectedFurnId = fid;
          this.game.scaleFurniture(fid, -1);
          this.applyFurnTransform(fid);
        }
        break;
      case 'cook-food':
        if (id) {
          const until = this.game.startCook(id);
          if (until) {
            sfx.click(this.sound());
            this.startCookTicker();
            this.render();
          }
        }
        break;
      case 'buy':
        if (id && this.game.buyItem(id)) {
          sfx.buy(this.sound());
          // Remount shop so owned/price state updates without waiting for a tick
          if (this.panel === 'shop') this.render();
        }
        break;
      case 'shop-tab':
        sfx.click(this.sound());
        this.shopTab = el.dataset.tab as typeof this.shopTab;
        this.render();
        break;
      case 'set-room':
        if (id) {
          sfx.click(this.sound());
          this.game.setRoom(id);
        }
        break;
      case 'daily':
        if (this.game.claimDaily()) sfx.reward(this.sound());
        break;
      case 'toggle-sound':
        this.game.toggleSound();
        sfx.click(this.game.state.soundEnabled);
        break;
      case 'play-game':
        if (id) {
          sfx.click(this.sound());
          this.startGame(id as MiniGameId);
        }
        break;
      case 'close-game':
        this.closeGame();
        this.render();
        break;
      case 'rename':
        this.promptRename();
        break;
      case 'reset':
        if (confirm('Reset all progress? This cannot be undone.')) {
          this.game.reset();
          this.panel = 'home';
        }
        break;
      case 'dismiss-tutorial':
        this.game.finishTutorial();
        break;
      default:
        break;
    }
  }

  private promptRename() {
    const pet = this.game.getActivePet();
    if (!pet) return;
    const name = prompt('Name your pet:', pet.name);
    if (name) {
      this.game.renamePet(pet.id, name);
      sfx.click(this.sound());
    }
  }

  private startGame(id: MiniGameId) {
    this.closeGame();
    this.activeGame = id;
    this.panel = 'games';
    this.render();
  }

  private closeGame() {
    this.cleanupGame?.();
    this.cleanupGame = null;
    this.activeGame = null;
  }

  private needBar(value: number, label: string, icon: string): string {
    const level = value < 30 ? 'low' : value < 60 ? 'mid' : 'high';
    return `
      <div class="need-row" title="${label}">
        <span class="need-icon">${icon}</span>
        <div class="need-track"><div class="need-fill ${level}" style="width:${value}%"></div></div>
        <span class="need-val">${Math.round(value)}</span>
      </div>`;
  }

  private shell(content: string): string {
    const { coins, soundEnabled } = this.game.state;
    const pet = this.game.getActivePet();
    const room = ROOMS[this.game.state.activeRoom] ?? ROOMS.meadow!;
    const nav: { id: PanelId; label: string; icon: string }[] = [
      { id: 'home', label: 'Home', icon: '🏠' },
      { id: 'kitchen', label: 'Kitchen', icon: '🍳' },
      { id: 'care', label: 'Care', icon: '💝' },
      { id: 'eggs', label: 'Eggs', icon: '🥚' },
      { id: 'games', label: 'Play', icon: '🎮' },
      { id: 'shop', label: 'Shop', icon: '🛒' },
      { id: 'pets', label: 'Pets', icon: '🐾' },
    ];

    return `
      <div class="app-shell" style="--room-gradient:${room.gradient}; --room-accent:${room.accent}">
        <header class="topbar">
          <div class="brand">
            <span class="brand-mark" aria-hidden="true">🐾</span>
            <div>
              <h1 class="brand-name">CutePets</h1>
              <p class="brand-tag">hatch · care · play</p>
            </div>
          </div>
          <div class="top-actions">
            <button class="chip coin-chip" title="Coins">${coins} 💰</button>
            <button class="icon-btn" data-action="nav" data-panel="kitchen" title="Kitchen">🍳</button>
            <button class="icon-btn" data-action="nav" data-panel="daily" title="Daily treasure">🎁</button>
            <button class="icon-btn" data-action="nav" data-panel="book" title="Pet Book">📖</button>
            <button class="icon-btn" data-action="nav" data-panel="achievements" title="Achievements">🏆</button>
            <button class="icon-btn" data-action="nav" data-panel="room" title="Room">🖼️</button>
            <button class="icon-btn" data-action="toggle-sound" title="Sound">${soundEnabled ? '🔊' : '🔇'}</button>
          </div>
        </header>

        <main class="stage">
          ${content}
        </main>

        <nav class="bottom-nav" aria-label="Main">
          ${nav
            .map(
              (n) => `
            <button class="nav-btn ${this.panel === n.id ? 'active' : ''}" data-action="nav" data-panel="${n.id}">
              <span class="nav-icon">${n.icon}</span>
              <span class="nav-label">${n.label}</span>
            </button>`,
            )
            .join('')}
        </nav>

        <div class="toasts" aria-live="polite">
          ${this.game.toasts
            .map(
              (t) =>
                `<div class="toast ${t.kind ?? 'info'} no-anim" data-toast-id="${t.id}">${esc(t.message)}</div>`,
            )
            .join('')}
        </div>

        ${this.renderFeedOverlay()}
        ${!this.game.state.tutorialDone ? this.tutorialOverlay(pet) : ''}
      </div>`;
  }

  private renderFeedOverlay(): string {
    if (this.feedOverlay === 'none' || !this.feedItemId) return '';
    const food = this.feedItemMeta();
    if (!food) return '';

    if (this.feedOverlay === 'pick') {
      const pets = this.game.state.pets;
      return `
        <div class="feed-modal" role="dialog" aria-label="Who to feed">
          <div class="feed-modal-card">
            <h3>Who gets the ${esc(food.name)}?</h3>
            <p>Pick a pet to feed</p>
            <div class="feed-pet-list">
              ${pets
                .map((p) => {
                  const mood = this.game.getMood(p) as Mood;
                  const asleep = p.isSleeping;
                  return `
                <button class="feed-pet-choice ${asleep ? 'asleep' : ''}" data-action="feed-pick-pet" data-id="${p.id}" ${
                  asleep ? 'disabled' : ''
                }>
                  <span class="feed-pet-art">${renderPetSvg(p.species, p.stage, mood, 72, p.variant)}</span>
                  <span class="feed-pet-meta">
                    <strong>${esc(p.name)}</strong>
                    <span class="muted tiny">${esc(petBreedLabel(p.species, p.variant))} · ${
                      asleep ? 'Sleeping' : `Hungry ${Math.round(p.needs.hunger)}`
                    }</span>
                  </span>
                  <span class="feed-pet-food" aria-hidden="true">${food.icon}</span>
                </button>`;
                })
                .join('')}
            </div>
            <button class="btn ghost wide" data-action="feed-cancel">Cancel</button>
          </div>
        </div>`;
    }

    const pet =
      this.game.state.pets.find((p) => p.id === this.feedPetId) ?? this.game.getActivePet();
    if (!pet) return '';
    const mood = this.game.getMood(pet) as Mood;
    const eating = this.feedOverlay === 'eating';
    const size = pet.stage === 'baby' ? 160 : pet.stage === 'child' ? 190 : 220;
    return `
      <div class="feed-modal feed-aim ${eating ? 'is-eating' : ''}" role="dialog" aria-label="Feed ${esc(pet.name)}">
        <div class="feed-aim-card">
          <h3>${eating ? `${esc(pet.name)} is eating!` : `Feed ${esc(pet.name)}`}</h3>
          <p>${
            eating
              ? 'Yum! Crumbs everywhere!'
              : `Drag the food to the glowing mouth, then tap`
          }</p>
          <div class="feed-stage">
            <div class="feed-pet-stage ${eating ? 'chomping' : ''}">
              ${renderPetSvg(pet.species, pet.stage, eating ? 'happy' : mood, size, pet.variant)}
              <button class="feed-mouth-target" data-action="feed-mouth" title="Mouth" ${
                eating ? 'disabled' : ''
              } aria-label="Put food in mouth"></button>
              ${
                eating
                  ? `<div class="mouth-particles" aria-hidden="true">
                       <span></span><span></span><span></span><span></span><span></span>
                       <span></span><span></span><span></span>
                     </div>`
                  : ''
              }
            </div>
          </div>
          ${eating ? '' : `<button class="btn ghost wide" data-action="feed-cancel">Cancel</button>`}
        </div>
        <div
          class="feed-cursor ${eating ? 'eaten' : ''}"
          id="feed-cursor"
          style="left:${this.feedCursor.x}px; top:${this.feedCursor.y}px"
          aria-hidden="true"
        >${food.icon}</div>
      </div>`;
  }

  private tutorialOverlay(pet: Pet | null): string {
    const hasEgg = this.game.state.eggs.length > 0;
    const msg = !pet && hasEgg
      ? 'Welcome! Tap your egg to hatch faster, then hatch when ready.'
      : pet
        ? 'Keep needs high with food, play, baths, and sleep. Earn coins in mini-games!'
        : 'Buy an egg from the shop to start your adventure.';
    return `
      <div class="tutorial">
        <div class="tutorial-card">
          <h2>Welcome to CutePets</h2>
          <p>${msg}</p>
          <button class="btn primary" data-action="dismiss-tutorial">Let's go!</button>
        </div>
      </div>`;
  }

  private ensureWalkState(pets: Pet[]): void {
    const ids = new Set(pets.map((p) => p.id));
    for (const id of [...this.petWalk.keys()]) {
      if (!ids.has(id)) this.petWalk.delete(id);
    }
    pets.forEach((p, i) => {
      if (this.petWalk.has(p.id)) return;
      const lane = 38 + (i % 3) * 16;
      this.petWalk.set(p.id, {
        x: 14 + ((i * 23) % 66) + Math.random() * 8,
        y: lane + Math.random() * 8,
        vx: (i % 2 === 0 ? 1 : -1) * (0.35 + Math.random() * 0.45),
        facing: i % 2 === 0 ? 1 : -1,
        bob: Math.random() * Math.PI * 2,
      });
    });
  }

  private walkContext(): { attr: 'data-room-pet' | 'data-bath-pet'; minX: number; maxX: number } | null {
    if (this.panel === 'home' && this.root.querySelector('.living-room') && !this.decorateMode) {
      return { attr: 'data-room-pet', minX: 8, maxX: 92 };
    }
    if (this.panel === 'bathroom' && this.bathOverlay === 'none' && this.root.querySelector('.bath-floor')) {
      return { attr: 'data-bath-pet', minX: 18, maxX: 78 };
    }
    return null;
  }

  private startWalking(): void {
    if (this.walkRaf) return;
    let last = performance.now();
    const step = (now: number) => {
      const ctx = this.walkContext();
      if (!ctx) {
        this.walkRaf = 0;
        return;
      }
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const pets = this.game.state.pets;
      this.ensureWalkState(pets);
      for (const pet of pets) {
        const w = this.petWalk.get(pet.id);
        if (!w) continue;
        const el = this.root.querySelector(`[${ctx.attr}="${pet.id}"]`) as HTMLElement | null;
        if (!el) continue;
        const art = el.querySelector('.room-pet-art, .bath-pet-art') as HTMLElement | null;
        if (pet.isSleeping) {
          el.style.transform = 'translate(-50%, -100%)';
          if (art) art.style.transform = `scaleX(${w.facing})`;
          el.classList.add('is-sleeping');
          continue;
        }
        el.classList.remove('is-sleeping');
        el.classList.toggle('is-wet', pet.isWet);
        if (this.shakingPetId === pet.id) el.classList.add('is-shaking');
        else el.classList.remove('is-shaking');
        w.x += w.vx * dt * 18;
        w.bob += dt * 6;
        if (w.x < ctx.minX) {
          w.x = ctx.minX;
          w.vx = Math.abs(w.vx);
          w.facing = 1;
        } else if (w.x > ctx.maxX) {
          w.x = ctx.maxX;
          w.vx = -Math.abs(w.vx);
          w.facing = -1;
        }
        // Occasional direction change
        if (Math.random() < 0.004) {
          w.vx *= -1;
          w.facing = w.vx >= 0 ? 1 : -1;
        }
        const bounce = Math.sin(w.bob) * 3;
        el.style.left = `${w.x}%`;
        el.style.top = `${w.y}%`;
        el.style.transform = `translate(-50%, -100%) translateY(${bounce}px)`;
        if (art) art.style.transform = `scaleX(${w.facing})`;
      }
      this.walkRaf = window.requestAnimationFrame(step);
    };
    this.walkRaf = window.requestAnimationFrame(step);
  }

  private detectShakeFx(): void {
    for (const pet of this.game.state.pets) {
      const wasWet = this.lastWetSnapshot.get(pet.id) ?? false;
      if (wasWet && !pet.isWet && this.game.waterMesses().some((m) => m.petId === pet.id)) {
        this.shakingPetId = pet.id;
        window.setTimeout(() => {
          if (this.shakingPetId === pet.id) this.shakingPetId = null;
        }, 1400);
      }
      this.lastWetSnapshot.set(pet.id, pet.isWet);
    }
  }

  private roomPetMarkup(pet: Pet, activeId: string | null): string {
    const mood = this.game.getMood(pet) as Mood;
    const dirty = this.game.isPetDirty(pet);
    const hungry = this.game.isPetHungry(pet);
    const food = HUNGER_THOUGHTS[pet.species] ?? '🍪';
    const walk = this.petWalk.get(pet.id) ?? { x: 50, y: 50, facing: 1 as const };
    const size = pet.stage === 'baby' ? 88 : pet.stage === 'child' ? 108 : 128;
    return `
      <button
        class="room-pet ${pet.id === activeId ? 'selected' : ''} ${dirty ? 'dirty' : ''} ${hungry ? 'hungry' : ''} mood-${mood}"
        data-action="select-pet"
        data-id="${pet.id}"
        data-room-pet="${pet.id}"
        style="left:${walk.x}%; top:${walk.y}%; transform: translate(-50%, -100%)"
        title="${esc(pet.name)}"
      >
        ${
          hungry
            ? `<span class="thought-bubble" aria-hidden="true"><span class="thought-food">${food}</span></span>`
            : ''
        }
        <span class="room-pet-art" style="transform: scaleX(${walk.facing})">
          ${renderPetSvg(pet.species, pet.stage, mood, size, pet.variant)}
          ${
            dirty
              ? `<span class="dirt-overlay" aria-hidden="true">
                   <span class="leaf l1">🍃</span>
                   <span class="leaf l2">🍂</span>
                   <span class="stick s1"></span>
                   <span class="stick s2"></span>
                   <span class="stink sk1"></span>
                   <span class="stink sk2"></span>
                   <span class="stink sk3"></span>
                 </span>`
              : ''
          }
        </span>
        <span class="room-pet-name">${esc(pet.name)}</span>
      </button>`;
  }

  private messBannerHtml(): string {
    const poop = this.game.poopMesses().length;
    const water = this.game.waterMesses().length;
    if (!poop && !water) return '';
    const bits: string[] = [];
    if (poop) {
      bits.push(
        this.game.hasScooper()
          ? `💩 ${poop} mess${poop > 1 ? 'es' : ''} — tap to scoop`
          : `💩 ${poop} mess${poop > 1 ? 'es' : ''} — buy a Poop Scooper!`,
      );
    }
    if (water) {
      bits.push(
        this.game.hasTowel()
          ? `💧 ${water} puddle${water > 1 ? 's' : ''} — mop with towel`
          : `💧 ${water} puddle${water > 1 ? 's' : ''} — buy a Fluffy Towel!`,
      );
    }
    const needShop =
      (poop > 0 && !this.game.hasScooper()) || (water > 0 && !this.game.hasTowel());
    return `<span>${bits.join(' · ')}</span>${
      needShop
        ? `<button class="btn tiny primary" data-action="nav" data-panel="shop">Shop</button>`
        : ''
    }`;
  }

  private messMarkup(filter?: MessKind): string {
    return this.game.state.messes
      .filter((m) => {
        const kind = m.kind ?? 'poop';
        return filter ? kind === filter : true;
      })
      .map((m) => {
        const kind = m.kind ?? 'poop';
        if (kind === 'water') {
          return `
      <button
        class="floor-mess water"
        data-action="wipe"
        data-id="${m.id}"
        style="left:${m.x}%; top:${m.y}%"
        title="${this.game.hasTowel() ? 'Mop puddle' : 'Need a Fluffy Towel!'}"
      >
        <span class="puddle" aria-hidden="true"></span>
      </button>`;
        }
        return `
      <button
        class="floor-mess"
        data-action="scoop"
        data-id="${m.id}"
        style="left:${m.x}%; top:${m.y}%"
        title="${this.game.hasScooper() ? 'Scoop it up' : 'Need a Poop Scooper!'}"
      >
        <span class="mess-swirl" aria-hidden="true">
          <span class="swirl-scoop s3"></span>
          <span class="swirl-scoop s2"></span>
          <span class="swirl-scoop s1"></span>
          <span class="swirl-peak"></span>
        </span>
      </button>`;
      })
      .join('');
  }

  private bathPetMarkup(pet: Pet, activeId: string | null): string {
    const mood = this.game.getMood(pet) as Mood;
    const walk = this.petWalk.get(pet.id) ?? { x: 50, y: 55, facing: 1 as const };
    const size = pet.stage === 'baby' ? 78 : pet.stage === 'child' ? 96 : 112;
    const wet = pet.isWet ? 'is-wet' : '';
    const shaking = this.shakingPetId === pet.id ? 'is-shaking' : '';
    return `
      <button
        class="bath-pet ${pet.id === activeId ? 'selected' : ''} ${wet} ${shaking} mood-${mood}"
        data-action="select-pet"
        data-id="${pet.id}"
        data-bath-pet="${pet.id}"
        style="left:${walk.x}%; top:${walk.y}%; transform: translate(-50%, -100%)"
        title="${esc(pet.name)}"
      >
        <span class="bath-pet-art" style="transform: scaleX(${walk.facing})">
          ${renderPetSvg(pet.species, pet.stage, mood, size, pet.variant)}
        </span>
        <span class="bath-pet-name">${esc(pet.name)}</span>
      </button>`;
  }

  private furnitureMarkup(zone: 'wall' | 'floor'): string {
    return this.game.state.placedFurniture
      .filter((p) => this.game.furnitureZone(p.type) === zone)
      .map((p) => this.furnPieceMarkup(p))
      .join('');
  }

  private applyFurnTransform(placedId: string) {
    const piece = this.game.state.placedFurniture.find((p) => p.id === placedId);
    const el = this.root.querySelector(`[data-furn-id="${placedId}"]`) as HTMLElement | null;
    if (!piece || !el) {
      this.patchLivingRoom();
      return;
    }
    el.style.setProperty('--furn-rot', `${piece.rotation ?? 0}deg`);
    el.style.setProperty('--furn-scale', String(piece.scale ?? 1));
    el.classList.toggle('selected', this.selectedFurnId === placedId);
    this.patchDecorateToolbar();
  }

  private decorateToolbarHtml(): string {
    if (!this.decorateMode) return '';
    const piece = this.game.state.placedFurniture.find((p) => p.id === this.selectedFurnId);
    if (!piece) {
      return `<div class="decorate-banner" id="decorate-toolbar">Tap a piece, then rotate or resize · pets hide while decorating</div>`;
    }
    const def = FURNITURE[piece.type]!;
    const rot = piece.rotation ?? 0;
    const scale = Math.round((piece.scale ?? 1) * 100);
    return `
      <div class="decorate-banner" id="decorate-toolbar">
        <span class="decor-selected">${esc(def.name)} · ${rot}° · ${scale}%</span>
        <div class="decor-tools">
          <button type="button" class="btn soft tiny" data-action="furn-rotate" data-id="${piece.id}">⟲ Rotate</button>
          <button type="button" class="btn soft tiny" data-action="furn-shrink" data-id="${piece.id}">− Smaller</button>
          <button type="button" class="btn soft tiny" data-action="furn-grow" data-id="${piece.id}">+ Bigger</button>
        </div>
      </div>`;
  }

  private patchDecorateToolbar() {
    const bar = this.root.querySelector('#decorate-toolbar');
    if (!bar) return;
    const wrap = document.createElement('div');
    wrap.innerHTML = this.decorateToolbarHtml().trim();
    const next = wrap.firstElementChild;
    if (next) bar.replaceWith(next);
  }

  private furnPieceMarkup(p: PlacedFurniture): string {
    const def = FURNITURE[p.type]!;
    const rot = p.rotation ?? 0;
    const scale = p.scale ?? 1;
    const selected = this.decorateMode && this.selectedFurnId === p.id;
    return `
      <div
        class="furn-piece furn-${p.type} ${this.decorateMode ? 'movable' : ''} ${selected ? 'selected' : ''}"
        data-furn-id="${p.id}"
        style="left:${p.x}%; top:${p.y}%; --furn-rot:${rot}deg; --furn-scale:${scale}"
        title="${this.decorateMode ? `Drag to move · use toolbar to rotate/resize` : def.name}"
      >
        <span class="furn-visual" aria-hidden="true"></span>
        ${this.decorateMode ? `<span class="furn-label">${esc(def.name)}</span>` : ''}
      </div>`;
  }

  private homeDock(pet: Pet): string {
    const mood = this.game.getMood(pet) as Mood;
    const breed = petBreedLabel(pet.species, pet.variant);
    const nextStage =
      pet.stage === 'baby'
        ? STAGE_THRESHOLDS.child
        : pet.stage === 'child'
          ? STAGE_THRESHOLDS.adult
          : null;
    return `
      <div class="home-dock" data-dock-pet="${pet.id}">
        <div class="pet-meta">
          <button class="name-btn" data-action="rename" title="Rename">
            <span class="pet-name">${esc(pet.name)}</span>
            <span class="edit-hint">✎</span>
          </button>
          <div class="pet-sub">
            <span class="pill">${breed}</span>
            <span class="pill stage">${pet.stage}</span>
            <span class="pill mood">${mood}</span>
          </div>
        </div>
        ${
          nextStage
            ? `<div class="growth">
                 <span>Growth</span>
                 <div class="need-track growth-track"><div class="need-fill high" style="width:${Math.min(100, (pet.carePoints / nextStage) * 100)}%"></div></div>
               </div>`
            : `<div class="growth grown">Fully grown ✨</div>`
        }
        <div class="needs-panel compact">
          ${NEED_META.map((n) => this.needBar(pet.needs[n.key], n.label, n.icon)).join('')}
        </div>
        <div class="quick-actions">
          <button class="btn soft" data-action="nav" data-panel="care">Care</button>
          <button class="btn soft" data-action="bathe" data-id="${pet.id}">🛁 Bath</button>
          <button class="btn primary" data-action="nav" data-panel="kitchen">🍳 Kitchen</button>
          <button class="btn soft" data-action="sleep">${pet.isSleeping ? 'Wake' : 'Sleep'}</button>
          <button class="btn soft ${this.decorateMode ? 'active-decor' : ''}" data-action="decorate-toggle">
            ${this.decorateMode ? 'Done' : 'Decorate'}
          </button>
          <button class="btn soft" data-action="nav" data-panel="games">Play</button>
        </div>
      </div>`;
  }

  private patchLivingRoom(): void {
    const room = this.root.querySelector('.living-room');
    if (!room) return;
    const pets = this.game.state.pets;
    this.ensureWalkState(pets);
    const active = this.game.getActivePet();
    const activeId = active?.id ?? null;

    // Sync pet nodes — hide completely while decorating
    const floor = this.root.querySelector('.living-floor');
    if (floor) {
      if (this.decorateMode) {
        floor.querySelectorAll('[data-room-pet]').forEach((n) => n.remove());
      } else {
        const existing = new Set(
          Array.from(floor.querySelectorAll('[data-room-pet]')).map(
            (el) => (el as HTMLElement).dataset.roomPet!,
          ),
        );
        for (const pet of pets) {
          let el = floor.querySelector(`[data-room-pet="${pet.id}"]`) as HTMLElement | null;
          if (!el) {
            floor.insertAdjacentHTML('beforeend', this.roomPetMarkup(pet, activeId));
            el = floor.querySelector(`[data-room-pet="${pet.id}"]`) as HTMLElement;
          }
          if (!el) continue;
          el.classList.toggle('selected', pet.id === activeId);
          el.classList.toggle('dirty', this.game.isPetDirty(pet));
          el.classList.toggle('hungry', this.game.isPetHungry(pet));
          const art = el.querySelector('.room-pet-art');
          if (art) {
            const dirty = this.game.isPetDirty(pet);
            let overlay = art.querySelector('.dirt-overlay');
            if (dirty && !overlay) {
              art.insertAdjacentHTML(
                'beforeend',
                `<span class="dirt-overlay" aria-hidden="true">
                   <span class="leaf l1">🍃</span>
                   <span class="leaf l2">🍂</span>
                   <span class="stick s1"></span>
                   <span class="stick s2"></span>
                   <span class="stink sk1"></span>
                   <span class="stink sk2"></span>
                   <span class="stink sk3"></span>
                 </span>`,
              );
            } else if (!dirty && overlay) {
              overlay.remove();
            }
          }
          const hungry = this.game.isPetHungry(pet);
          let bubble = el.querySelector('.thought-bubble');
          if (hungry && !bubble) {
            const food = HUNGER_THOUGHTS[pet.species] ?? '🍪';
            el.insertAdjacentHTML(
              'afterbegin',
              `<span class="thought-bubble" aria-hidden="true"><span class="thought-food">${food}</span></span>`,
            );
          } else if (!hungry && bubble) {
            bubble.remove();
          }
          existing.delete(pet.id);
        }
        for (const gone of existing) {
          floor.querySelector(`[data-room-pet="${gone}"]`)?.remove();
        }
      }

      // Refresh messes
      floor.querySelectorAll('.floor-mess').forEach((n) => n.remove());
      if (!this.decorateMode) {
        floor.insertAdjacentHTML('beforeend', this.messMarkup());
      }

      // Refresh floor furniture (skip while dragging / transforming)
      if (!this.dragFurnId) {
        floor.querySelectorAll('.furn-piece').forEach((n) => n.remove());
        floor.insertAdjacentHTML('afterbegin', this.furnitureMarkup('floor'));
      }
    }

    const wall = this.root.querySelector('.living-wall');
    if (wall && !this.dragFurnId) {
      wall.querySelectorAll('.furn-piece').forEach((n) => n.remove());
      wall.insertAdjacentHTML('beforeend', this.furnitureMarkup('wall'));
    }

    const roomEl = this.root.querySelector('.living-room');
    roomEl?.classList.toggle('decorating', this.decorateMode);

    const banner = this.root.querySelector('.mess-banner');
    if (banner) {
      const html = this.messBannerHtml();
      if (!html) {
        banner.classList.add('hidden');
        banner.innerHTML = '';
      } else {
        banner.classList.remove('hidden');
        banner.innerHTML = html;
      }
    }

    const dockHost = this.root.querySelector('.home-dock-host');
    if (dockHost && active) {
      dockHost.innerHTML = this.homeDock(active);
    }
  }

  private renderHome(): string {
    const pets = this.game.state.pets;
    if (!pets.length) {
      const egg = this.game.state.eggs[0];
      if (egg) return this.renderEggsFocus(egg);
      return `
        <section class="panel home empty">
          <div class="empty-state">
            <div class="empty-art">🥚</div>
            <h2>No pets yet</h2>
            <p>Grab an egg from the shop and hatch your first friend.</p>
            <button class="btn primary" data-action="nav" data-panel="shop">Visit Shop</button>
          </div>
        </section>`;
    }

    this.ensureWalkState(pets);
    const active = this.game.getActivePet() ?? pets[0]!;
    const messBanner = this.messBannerHtml();

    const placed = this.game.state.placedFurniture.length;
    return `
      <section class="panel home living">
        <div class="mess-banner ${messBanner && !this.decorateMode ? '' : 'hidden'}">
          ${messBanner}
        </div>
        ${
          this.decorateMode
            ? this.decorateToolbarHtml()
            : !placed
              ? `<div class="empty-house-hint">Empty house — buy furniture in the Shop, then tap Decorate</div>`
              : ''
        }
        <div class="living-room ${this.decorateMode ? 'decorating' : ''}" aria-label="Living room">
          <div class="living-wall">
            <div class="living-window"></div>
            <button class="kitchen-door" data-action="nav" data-panel="kitchen" title="Go to kitchen">
              <span class="kitchen-door-label">🍳 Kitchen</span>
            </button>
            ${this.furnitureMarkup('wall')}
          </div>
          <div class="living-floor">
            ${this.furnitureMarkup('floor')}
            ${this.decorateMode ? '' : pets.map((p) => this.roomPetMarkup(p, active.id)).join('')}
            ${this.decorateMode ? '' : this.messMarkup()}
          </div>
        </div>
        <div class="home-dock-host">
          ${this.homeDock(active)}
        </div>
      </section>`;
  }

  private renderEggsFocus(egg: Egg): string {
    return `
      <section class="panel home">
        <div class="room-bg" aria-hidden="true"><div class="room-floor"></div></div>
        <div class="pet-stage hatch-focus">
          <h2 class="focus-title">Your egg is waiting</h2>
          <p class="focus-sub">Tap to speed up hatching</p>
          ${this.eggCard(egg, true)}
          <button class="btn soft" data-action="nav" data-panel="eggs">All eggs</button>
        </div>
      </section>`;
  }

  private eggCard(egg: Egg, large = false): string {
    const def = EGGS[egg.type]!;
    const ready = this.game.isEggReady(egg);
    const prog = Math.round(this.game.eggProgress(egg) * 100);
    const remaining = egg.hatchAt - Date.now();
    return `
      <div class="egg-card ${large ? 'large' : ''} ${ready ? 'ready' : ''}">
        <button class="egg-tap" data-egg-tap="${egg.id}" ${ready ? 'disabled' : ''}>
          ${renderEggSvg(egg.type, !ready, large ? 140 : 96)}
        </button>
        <div class="egg-info">
          <strong>${def.name}</strong>
          <div class="need-track"><div class="need-fill high" style="width:${prog}%"></div></div>
          <p class="muted">${ready ? 'Ready to hatch!' : `${formatRemaining(remaining)} · taps ${egg.taps}/${egg.tapsNeeded}`}</p>
          ${
            ready
              ? `<button class="btn primary" data-action="hatch" data-id="${egg.id}">Hatch!</button>`
              : `<p class="tiny">Keep tapping…</p>`
          }
        </div>
      </div>`;
  }

  private renderEggs(): string {
    const eggs = this.game.state.eggs;
    return `
      <section class="panel scroll">
        <header class="panel-head">
          <h2>Eggs</h2>
          <p>Timers run in real time — even while you're away. Tap to hurry!</p>
        </header>
        <div class="egg-list">
          ${
            eggs.length
              ? eggs.map((e) => this.eggCard(e)).join('')
              : `<div class="empty-state compact"><p>No eggs incubating.</p><button class="btn primary" data-action="nav" data-panel="shop">Buy an egg</button></div>`
          }
        </div>
      </section>`;
  }

  private patchBathroomHud(): void {
    const alerts = this.root.querySelector('#bath-alerts');
    const pet = this.game.getActivePet();
    if (alerts && pet) {
      alerts.innerHTML = this.bathroomAlerts(pet);
    }
    const actions = this.root.querySelector('#bath-actions');
    if (actions && pet && this.bathOverlay === 'none') {
      const hasTowel = this.game.hasTowel();
      const doctor = pet.needsDoctor
        ? `<button class="btn warn" data-action="visit-doctor" data-id="${pet.id}">🩺 Doctor (${DOCTOR_COST}💰)</button>`
        : '';
      const dentist =
        pet.needsDentist || pet.hasCavities
          ? `<button class="btn warn" data-action="visit-dentist" data-id="${pet.id}">🦷 Dentist (${DENTIST_COST}💰)</button>`
          : '';
      const towel = pet.isWet
        ? hasTowel
          ? `<button class="btn primary" data-action="dry-towel" data-id="${pet.id}">🧺 Dry with towel</button>`
          : `<button class="btn warn" data-action="nav" data-panel="shop">Buy a towel</button>`
        : '';
      const tip = !hasTowel ? `<span class="muted tiny">Shop tip: Fluffy Towel (45💰)</span>` : '';
      actions.innerHTML = `
          ${doctor}
          ${dentist}
          ${towel}
          <button class="btn soft" data-action="sink">Use sink</button>
          <button class="btn soft" data-action="toilet" data-id="${pet.id}">Go potty</button>
          <button class="btn ${pet.isWet ? 'soft' : 'primary'}" data-action="tub-bath" data-id="${pet.id}">Take a bath</button>
          ${tip}`;
    }
    const floor = this.root.querySelector('#bath-floor');
    if (floor && this.bathOverlay === 'none') {
      floor.querySelectorAll('.floor-mess').forEach((n) => n.remove());
      floor.insertAdjacentHTML('beforeend', this.messMarkup('water'));
      for (const p of this.game.state.pets) {
        const el = floor.querySelector(`[data-bath-pet="${p.id}"]`) as HTMLElement | null;
        if (el) el.classList.toggle('is-wet', p.isWet);
      }
    }
    const washFill = this.root.querySelector('#wash-fill') as HTMLElement | null;
    if (washFill) washFill.style.width = `${this.washProgress}%`;
    const brushFill = this.root.querySelector('#brush-fill') as HTMLElement | null;
    if (brushFill) brushFill.style.width = `${this.brushProgress}%`;
    const washLabel = this.root.querySelector('#wash-label');
    if (washLabel) washLabel.textContent = this.washStatusText();
    const brushLabel = this.root.querySelector('#brush-label');
    if (brushLabel) brushLabel.textContent = this.brushStatusText();
    const washZone = this.root.querySelector('.scrub-zone.hands');
    if (washZone) {
      washZone.classList.toggle(
        'active',
        this.washPhase === 'scrub' || (this.washPhase === 'rinse' && this.tapOn),
      );
      washZone.classList.toggle('done', this.washPhase === 'done');
      washZone.classList.toggle('soapy', this.washPhase === 'scrub' && this.soapApplied);
      washZone.classList.toggle('rinsing', this.washPhase === 'rinse' && this.tapOn);
    }
    const stepChips = this.root.querySelectorAll('[data-wash-step]');
    stepChips.forEach((el) => {
      const step = (el as HTMLElement).dataset.washStep;
      el.classList.toggle('current', step === this.washPhase);
      const order = ['soap', 'scrub', 'rinse', 'dry', 'done'];
      const done = order.indexOf(step ?? '') < order.indexOf(this.washPhase);
      el.classList.toggle('complete', done);
    });
    const brushZone = this.root.querySelector('.scrub-zone.teeth');
    if (brushZone) {
      brushZone.classList.toggle('active', this.brushPhase === 'brush');
      brushZone.classList.toggle('done', this.brushPhase === 'done');
      brushZone.classList.toggle('dirty', !this.pasteApplied || this.brushProgress < 100);
      brushZone.classList.toggle('clean', this.brushProgress >= 100);
    }
  }

  private washStatusText(): string {
    if (this.washPhase === 'soap') return '1 · Put soap on their paws';
    if (this.washPhase === 'scrub') return `2 · Scrub those paws! ${Math.floor(this.washProgress)}%`;
    if (this.washPhase === 'rinse') {
      return this.tapOn
        ? `3 · Rinse under the tap! ${Math.floor(this.washProgress)}%`
        : '3 · Turn the tap on to rinse';
    }
    if (this.washPhase === 'dry') return '4 · Dry their paws with a towel';
    return 'Paws are clean!';
  }

  private brushStatusText(): string {
    if (this.brushPhase === 'paste') return 'Squirt toothpaste first';
    if (this.brushPhase === 'brush') return `Brush those teeth! ${Math.floor(this.brushProgress)}%`;
    return 'Sparkling smile!';
  }

  private bathroomAlerts(pet: Pet): string {
    const bits: string[] = [];
    if (pet.isWet) {
      const left = pet.wetSince != null ? Math.max(0, SHAKE_DRY_MS - (Date.now() - pet.wetSince)) : 0;
      const secs = Math.ceil(left / 1000);
      bits.push(
        this.game.hasTowel()
          ? `<span class="bath-chip warn">Soaking wet — towel them${secs > 0 ? ` (${secs}s)` : ''}!</span>`
          : `<span class="bath-chip danger">Wet! Buy a towel or they'll shake (${secs}s)</span>`,
      );
    }
    const puddles = this.game.waterMesses().length;
    if (puddles > 0) {
      bits.push(
        `<span class="bath-chip danger">💧 ${puddles} puddle${puddles > 1 ? 's' : ''} — mop or someone will slip!</span>`,
      );
    }
    if (pet.handsDirty) bits.push(`<span class="bath-chip warn">Paws dirty — wash hands!</span>`);
    if (pet.needsDoctor) bits.push(`<span class="bath-chip danger">Needs doctor (${DOCTOR_COST}💰)</span>`);
    if (pet.hasCavities && !pet.needsDentist) {
      bits.push(`<span class="bath-chip warn">Cavities forming</span>`);
    }
    if (pet.needsDentist) bits.push(`<span class="bath-chip danger">Needs dentist (${DENTIST_COST}💰)</span>`);
    if (pet.teethClean < 45 && !pet.hasCavities) {
      bits.push(`<span class="bath-chip">Teeth need brushing</span>`);
    }
    return bits.join('');
  }

  private renderBathroom(): string {
    const pet = this.game.getActivePet();
    if (!pet) {
      return `<section class="panel scroll"><div class="empty-state"><p>Hatch a pet first.</p></div></section>`;
    }
    const pets = this.game.state.pets;
    this.ensureWalkState(pets);
    // Keep bathroom walkers mid-floor so they clear the tub & toilet
    for (const p of pets) {
      const w = this.petWalk.get(p.id);
      if (!w) continue;
      w.y = 48 + (pets.indexOf(p) % 3) * 14;
      w.x = Math.min(78, Math.max(18, w.x));
    }
    const activeId = pet.id;
    const splashing = Date.now() < this.splashUntil;
    const overlay = this.renderBathOverlay(pet);
    const hasTowel = this.game.hasTowel();

    return `
      <section class="panel bathroom">
        <header class="panel-head row">
          <div>
            <h2>Bathroom</h2>
            <p>Tub, sink & toilet — pets wander the tiles</p>
          </div>
          <button class="btn soft" data-action="nav" data-panel="home">Back</button>
        </header>
        <div class="bath-alerts" id="bath-alerts">${this.bathroomAlerts(pet)}</div>
        <div class="bathroom-scene">
          <div class="bath-wall">
            <div class="bath-mirror" aria-hidden="true">
              <div class="bath-mirror-glass"></div>
              <div class="bath-mirror-frame"></div>
            </div>
            <button class="bath-prop sink" data-action="sink" title="Sink">
              <span class="bath-prop-label">Sink</span>
              <span class="sink-cabinet" aria-hidden="true"></span>
              <span class="sink-basin"></span>
              <span class="sink-faucet ${this.tapOn ? 'on' : ''}"></span>
            </button>
          </div>
          <div class="bath-floor" id="bath-floor">
            <button class="bath-prop tub ${splashing ? 'splashing' : ''}" data-action="tub-bath" data-id="${pet.id}" title="Bathtub">
              <span class="bath-prop-label">Tub</span>
              <span class="tub-faucet" aria-hidden="true"></span>
              <span class="tub-body">
                <span class="tub-inner"><span class="tub-water"></span></span>
              </span>
              <span class="tub-foot left" aria-hidden="true"></span>
              <span class="tub-foot right" aria-hidden="true"></span>
              <span class="tub-splash-drops" aria-hidden="true">
                <span></span><span></span><span></span><span></span><span></span>
              </span>
            </button>
            <button class="bath-prop toilet" data-action="toilet" data-id="${pet.id}" title="Toilet">
              <span class="bath-prop-label">Toilet</span>
              <span class="toilet-unit">
                <span class="toilet-tank"></span>
                <span class="toilet-seat"><span class="toilet-water"></span></span>
                <span class="toilet-base"></span>
              </span>
            </button>
            ${this.messMarkup('water')}
            ${pets.map((p) => this.bathPetMarkup(p, activeId)).join('')}
          </div>
        </div>
        <div class="bath-actions" id="bath-actions">
          ${
            pet.needsDoctor
              ? `<button class="btn warn" data-action="visit-doctor" data-id="${pet.id}">🩺 Doctor (${DOCTOR_COST}💰)</button>`
              : ''
          }
          ${
            pet.needsDentist || pet.hasCavities
              ? `<button class="btn warn" data-action="visit-dentist" data-id="${pet.id}">🦷 Dentist (${DENTIST_COST}💰)</button>`
              : ''
          }
          ${
            pet.isWet
              ? hasTowel
                ? `<button class="btn primary" data-action="dry-towel" data-id="${pet.id}">🧺 Dry with towel</button>`
                : `<button class="btn warn" data-action="nav" data-panel="shop">Buy a towel</button>`
              : ''
          }
          <button class="btn soft" data-action="sink">Use sink</button>
          <button class="btn soft" data-action="toilet" data-id="${pet.id}">Go potty</button>
          <button class="btn ${pet.isWet ? 'soft' : 'primary'}" data-action="tub-bath" data-id="${pet.id}">Take a bath</button>
          ${!hasTowel ? `<span class="muted tiny">Shop tip: Fluffy Towel (45💰)</span>` : ''}
        </div>
        ${overlay}
      </section>`;
  }

  private washStepChips(): string {
    const steps: { id: WashPhase; label: string }[] = [
      { id: 'soap', label: 'Soap' },
      { id: 'scrub', label: 'Scrub' },
      { id: 'rinse', label: 'Rinse' },
      { id: 'dry', label: 'Dry' },
    ];
    const order = ['soap', 'scrub', 'rinse', 'dry', 'done'];
    const cur = order.indexOf(this.washPhase);
    return `
      <div class="wash-steps" aria-hidden="true">
        ${steps
          .map((s, i) => {
            const cls =
              s.id === this.washPhase ? 'current' : i < cur ? 'complete' : '';
            return `<span class="wash-step ${cls}" data-wash-step="${s.id}">${s.label}</span>`;
          })
          .join('<span class="wash-step-sep">→</span>')}
      </div>`;
  }

  private renderBathOverlay(pet: Pet): string {
    if (this.bathOverlay === 'none') return '';

    if (this.bathOverlay === 'toilet') {
      const phase = this.toiletPhase;
      const title =
        phase === 'sit'
          ? `${pet.name} sat down…`
          : phase === 'going'
            ? 'Doing their business…'
            : 'All done!';
      const hint =
        phase === 'sit'
          ? 'Give them a moment on the toilet.'
          : phase === 'going'
            ? 'Tap when they finish.'
            : 'Please wash your hands!';
      return `
        <div class="bath-modal" role="dialog" aria-label="Toilet">
          <div class="bath-modal-card toilet-scene ${phase}">
            <h3>${esc(title)}</h3>
            <p>${esc(hint)}</p>
            <div class="toilet-stage">
              <div class="toilet-prop-lg" aria-hidden="true">
                <span class="toilet-unit">
                  <span class="toilet-tank"></span>
                  <span class="toilet-seat"><span class="toilet-water"></span></span>
                  <span class="toilet-base"></span>
                </span>
              </div>
              <div class="toilet-sitter ${phase === 'sit' || phase === 'going' ? 'seated' : 'hop-off'}">
                ${renderPetSvg(pet.species, pet.stage, phase === 'prompt' ? 'happy' : 'okay', 96, pet.variant)}
              </div>
              ${phase === 'going' ? `<div class="toilet-busy" aria-hidden="true"><span></span><span></span><span></span></div>` : ''}
            </div>
            ${
              phase === 'going'
                ? `<button class="btn primary wide" data-action="toilet-finish">All finished!</button>`
                : phase === 'prompt'
                  ? `<div class="wash-prompt">
                       <p class="wash-prompt-text">Please wash your hands!</p>
                       <button class="btn primary wide" data-action="toilet-wash">🧼 Wash paws at the sink</button>
                       <button class="btn ghost wide" data-action="sink-close">Later</button>
                     </div>`
                  : `<p class="tiny muted center">…</p>`
            }
          </div>
        </div>`;
    }

    if (this.bathOverlay === 'sink-menu') {
      return `
        <div class="bath-modal" role="dialog">
          <div class="bath-modal-card">
            <h3>Sink</h3>
            <p>What should ${esc(pet.name)} do?</p>
            <button class="btn soft wide" data-action="sink-wash">🧼 Wash paws</button>
            <button class="btn soft wide" data-action="sink-brush">🪥 Brush teeth</button>
            <button class="btn ghost wide" data-action="sink-close">Cancel</button>
          </div>
        </div>`;
    }

    if (this.bathOverlay === 'wash-hands') {
      const scrubbing = this.washPhase === 'scrub';
      const rinsing = this.washPhase === 'rinse';
      const drying = this.washPhase === 'dry';
      const zoneActive =
        scrubbing || (rinsing && this.tapOn) ? 'active' : this.washPhase === 'done' ? 'done' : '';
      return `
        <div class="bath-modal" role="dialog" aria-label="Wash paws">
          <div class="bath-modal-card wash-game">
            <h3>Wash paws</h3>
            ${this.washStepChips()}
            <p id="wash-label">${esc(this.washStatusText())}</p>
            <div class="wash-tools">
              <button class="tool-btn soap ${this.soapApplied ? 'used' : ''}" data-action="apply-soap" ${
                this.washPhase === 'soap' ? '' : 'disabled'
              }>
                <span class="tool-emoji">🧴</span>
                <span>Soap</span>
              </button>
              <button class="tool-btn tap ${this.tapOn ? 'on' : ''}" data-action="toggle-tap" ${
                rinsing ? '' : 'disabled'
              }>
                <span class="tool-emoji">🚰</span>
                <span>${this.tapOn ? 'Tap on' : 'Tap'}</span>
              </button>
              <button class="tool-btn towel ${drying ? 'ready' : ''}" data-action="dry-paws" ${
                drying ? '' : 'disabled'
              }>
                <span class="tool-emoji">🧺</span>
                <span>Dry</span>
              </button>
            </div>
            <div class="scrub-zone hands ${zoneActive} ${scrubbing && this.soapApplied ? 'soapy' : ''} ${
              rinsing && this.tapOn ? 'rinsing' : ''
            }"
                 data-action="scrub-hands">
              ${renderPetSvg(pet.species, pet.stage, this.game.getMood(pet), 100, pet.variant)}
              <span class="scrub-hint">${
                scrubbing
                  ? 'Scrub here!'
                  : rinsing
                    ? this.tapOn
                      ? 'Rinse here!'
                      : 'Turn tap on…'
                    : drying
                      ? 'Ready to dry'
                      : this.washPhase === 'done'
                        ? 'Clean!'
                        : 'Soap first…'
              }</span>
            </div>
            <div class="hygiene-bar">
              <div class="hygiene-fill" id="wash-fill" style="width:${
                drying || this.washPhase === 'done' ? 100 : this.washProgress
              }%"></div>
            </div>
            <button class="btn ghost wide" data-action="sink-close">Close</button>
          </div>
        </div>`;
    }

    // brush-teeth
    const dirt = Math.max(0, 100 - pet.teethClean);
    const dirtyClass = this.brushProgress >= 100 ? 'clean' : 'dirty';
    return `
      <div class="bath-modal" role="dialog">
        <div class="bath-modal-card brush-game">
          <h3>Brush teeth</h3>
          <p id="brush-label">${esc(this.brushStatusText())}</p>
          <p class="tiny muted">Teeth look ${dirt > 50 || !this.pasteApplied ? 'very dirty' : 'better'} — toothpaste first!</p>
          <div class="wash-tools">
            <button class="tool-btn paste ${this.pasteApplied ? 'used' : ''}" data-action="apply-paste" ${this.pasteApplied ? 'disabled' : ''}>
              <span class="tool-emoji">🪥</span>
              <span>Toothpaste</span>
            </button>
          </div>
          <div class="scrub-zone teeth ${dirtyClass} ${this.brushPhase === 'brush' ? 'active' : ''} ${this.brushPhase === 'done' ? 'done' : ''}"
               data-action="scrub-teeth">
            <div class="teeth-face">
              ${renderPetSvg(pet.species, pet.stage, this.game.getMood(pet), 90, pet.variant)}
              <div class="teeth-plaque ${this.brushProgress >= 100 ? 'gone' : ''}" style="opacity:${Math.max(0.15, 1 - this.brushProgress / 100)}"></div>
            </div>
            <span class="scrub-hint">${this.brushPhase === 'brush' ? 'Brush here!' : this.brushPhase === 'done' ? 'Sparkly!' : 'Add toothpaste…'}</span>
          </div>
          <div class="hygiene-bar">
            <div class="hygiene-fill mint" id="brush-fill" style="width:${this.brushProgress}%"></div>
          </div>
          <button class="btn ghost wide" data-action="sink-close">Close</button>
        </div>
      </div>`;
  }

  private renderCare(): string {
    const pet = this.game.getActivePet();
    if (!pet) {
      return `<section class="panel scroll"><div class="empty-state"><p>Hatch a pet first.</p></div></section>`;
    }
    const cooked = this.game.cookedFoodItems();
    const raw = this.game.fridgeItems();
    const toys = SHOP_ITEMS.filter((i) => i.category === 'toy');
    const meds = SHOP_ITEMS.filter((i) => i.category === 'medicine');

    const cookedBtn = (item: { id: string; qty: number; name: string; icon: string }) => {
      const def = SHOP_ITEMS.find((s) => s.id === item.id);
      return `
        <button class="inv-item" data-action="use-item" data-id="${item.id}">
          <span class="inv-icon">${item.icon}</span>
          <span class="inv-name">${esc(item.name)}</span>
          <span class="inv-qty">×${item.qty}</span>
          <span class="inv-desc">${esc(def?.description?.replace(/^Raw[^.]*\.\s*/i, '') ?? 'Cooked meal')}</span>
        </button>`;
    };

    const rawBtn = (item: { id: string; qty: number; name: string; icon: string }) => `
        <button class="inv-item raw-warn" data-action="use-item" data-id="${item.id}">
          <span class="inv-icon">${item.icon}</span>
          <span class="inv-name">${esc(item.name)}</span>
          <span class="inv-qty">×${item.qty}</span>
          <span class="raw-tag">RAW — will make them sick!</span>
        </button>`;

    const emptyFood =
      !cooked.length && !raw.length
        ? `<div class="empty-state compact"><p>No food — buy groceries, then cook them in the Kitchen.</p></div>`
        : '';

    return `
      <section class="panel scroll">
        <header class="panel-head">
          <h2>Care for ${esc(pet.name)}</h2>
          <p>${
            pet.isSleeping
              ? 'Sleeping — wake them to care.'
              : esc(petBreedPersonality(pet.species, pet.variant))
          }</p>
        </header>
        <div class="care-actions">
          <button class="btn soft wide" data-action="bathe">🛁 Bathroom</button>
          <button class="btn soft wide" data-action="nav" data-panel="kitchen">🍳 Kitchen</button>
          <button class="btn soft wide" data-action="sleep">${pet.isSleeping ? '☀️ Wake up' : '😴 Put to sleep'}</button>
          ${
            pet.needsDoctor
              ? `<button class="btn warn wide" data-action="visit-doctor">🩺 Take to doctor (${DOCTOR_COST}💰)</button>`
              : ''
          }
          ${
            pet.needsDentist || pet.hasCavities
              ? `<button class="btn warn wide" data-action="visit-dentist">🦷 Take to dentist (${DENTIST_COST}💰)</button>`
              : ''
          }
        </div>
        <h3 class="section-label">Cooked food</h3>
        <div class="inv-grid">
          ${cooked.length ? cooked.map(cookedBtn).join('') : emptyFood && !raw.length ? emptyFood : `<p class="muted tiny">Cook groceries in the Kitchen first.</p>`}
        </div>
        ${
          raw.length
            ? `<h3 class="section-label">Raw (fridge)</h3>
               <div class="inv-grid">${raw.map(rawBtn).join('')}</div>
               <p class="muted center tiny">Feeding raw food makes pets sick — bake it in the oven!</p>`
            : ''
        }
        <h3 class="section-label">Toys</h3>
        <div class="inv-grid">${toys
          .map((item) => {
            const qty = this.game.inventoryQty(item.id);
            return `
        <button class="inv-item ${qty ? '' : 'empty'}" data-action="use-item" data-id="${item.id}" ${qty ? '' : 'disabled'}>
          <span class="inv-icon">${item.icon}</span>
          <span class="inv-name">${item.name}</span>
          <span class="inv-qty">×${qty}</span>
          <span class="inv-desc">${item.description}</span>
        </button>`;
          })
          .join('')}</div>
        <h3 class="section-label">Medicine</h3>
        <div class="inv-grid">${meds
          .map((item) => {
            const qty = this.game.inventoryQty(item.id);
            return `
        <button class="inv-item ${qty ? '' : 'empty'}" data-action="use-item" data-id="${item.id}" ${qty ? '' : 'disabled'}>
          <span class="inv-icon">${item.icon}</span>
          <span class="inv-name">${item.name}</span>
          <span class="inv-qty">×${qty}</span>
          <span class="inv-desc">${item.description}</span>
        </button>`;
          })
          .join('')}</div>
        <p class="muted center tiny">Out of items? Visit the shop.</p>
      </section>`;
  }

  private startCookTicker() {
    if (this.cookTimer) window.clearInterval(this.cookTimer);
    this.cookTimer = window.setInterval(() => {
      if (!this.game.isOvenBusy()) {
        window.clearInterval(this.cookTimer);
        this.cookTimer = 0;
        if (this.panel === 'kitchen') this.render();
        return;
      }
      this.patchKitchenHud();
    }, 200);
  }

  private patchKitchenHud() {
    const fill = this.root.querySelector('#cook-fill') as HTMLElement | null;
    if (fill) {
      fill.style.width = `${Math.round(this.game.cookProgress() * 100)}%`;
    }
    const oven = this.root.querySelector('.oven-body');
    oven?.classList.toggle('cooking', this.game.isOvenBusy());
    const status = this.root.querySelector('#oven-status');
    if (status) {
      status.textContent = this.game.isOvenBusy()
        ? `Baking… ${Math.round(this.game.cookProgress() * 100)}%`
        : 'Oven ready — pick something from the fridge';
    }
  }

  private renderKitchen(): string {
    const fridge = this.game.fridgeItems();
    const cooked = this.game.cookedFoodItems();
    const busy = this.game.isOvenBusy();
    const prog = Math.round(this.game.cookProgress() * 100);

    return `
      <section class="panel kitchen scroll">
        <header class="panel-head row">
          <div>
            <h2>Kitchen</h2>
            <p>Fridge holds raw groceries · oven cooks them</p>
          </div>
          <button class="btn soft" data-action="nav" data-panel="home">Back</button>
        </header>
        <div class="kitchen-scene" aria-label="Kitchen">
          <div class="kitchen-wall"></div>
          <div class="kitchen-counter" aria-hidden="true"></div>
          <div class="kitchen-floor"></div>
          <button class="kitchen-prop kitchen-fridge" data-action="nav" data-panel="kitchen" title="Fridge">
            <span class="kit-label">Fridge</span>
            <span class="fridge-body" aria-hidden="true"></span>
          </button>
          <button class="kitchen-prop kitchen-oven" title="Oven">
            <span class="kit-label">Oven</span>
            <span class="oven-body ${busy ? 'cooking' : ''}" aria-hidden="true">
              <span class="oven-knobs"><span></span><span></span><span></span></span>
            </span>
          </button>
        </div>
        <div class="kitchen-panels" id="kitchen-panels">
          <div class="kitchen-card">
            <h3>🧊 Fridge (raw)</h3>
            <div class="kitchen-list">
              ${
                fridge.length
                  ? fridge
                      .map(
                        (item) => `
                <div class="kitchen-row raw">
                  <span>${item.icon}</span>
                  <div>
                    <div>${esc(item.name)} ×${item.qty}</div>
                    <div class="muted">Cook before feeding</div>
                  </div>
                  <button class="btn primary" data-action="cook-food" data-id="${item.id}" ${busy ? 'disabled' : ''}>Cook</button>
                </div>`,
                      )
                      .join('')
                  : `<p class="muted">Empty — buy food in the Shop (arrives raw).</p>`
              }
            </div>
          </div>
          <div class="kitchen-card">
            <h3>🔥 Oven</h3>
            <p class="muted" id="oven-status">${
              busy ? `Baking… ${prog}%` : 'Oven ready — pick something from the fridge'
            }</p>
            <div class="cook-bar"><div class="cook-fill" id="cook-fill" style="width:${prog}%"></div></div>
          </div>
          <div class="kitchen-card">
            <h3>🍽️ Ready to serve</h3>
            <div class="kitchen-list">
              ${
                cooked.length
                  ? cooked
                      .map(
                        (item) => `
                <div class="kitchen-row">
                  <span>${item.icon}</span>
                  <div>
                    <div>${esc(item.name)} ×${item.qty}</div>
                    <div class="muted">Safe to feed</div>
                  </div>
                  <button class="btn soft" data-action="use-item" data-id="${item.id}">Feed…</button>
                </div>`,
                      )
                      .join('')
                  : `<p class="muted">Nothing cooked yet.</p>`
              }
            </div>
          </div>
        </div>
      </section>`;
  }

  private renderShop(): string {
    const tabs: { id: typeof this.shopTab; label: string }[] = [
      { id: 'food', label: 'Food' },
      { id: 'toy', label: 'Toys' },
      { id: 'medicine', label: 'Meds' },
      { id: 'tool', label: 'Tools' },
      { id: 'furniture', label: 'Furniture' },
      { id: 'decor', label: 'Rooms' },
      { id: 'egg', label: 'Eggs' },
    ];
    const items = SHOP_ITEMS.filter((i) => i.category === this.shopTab);
    return `
      <section class="panel scroll">
        <header class="panel-head">
          <h2>Shop</h2>
          <p>Spend coins on treats, toys, furniture, rooms & eggs</p>
        </header>
        <div class="tabs">
          ${tabs
            .map(
              (t) =>
                `<button class="tab ${this.shopTab === t.id ? 'active' : ''}" data-action="shop-tab" data-tab="${t.id}">${t.label}</button>`,
            )
            .join('')}
        </div>
        <div class="shop-grid">
          ${items
            .map((item) => {
              const owned =
                (item.category === 'decor' &&
                  item.roomId &&
                  this.game.state.ownedDecor.includes(item.roomId)) ||
                (item.category === 'furniture' &&
                  item.furnitureType &&
                  this.game.state.ownedFurniture.includes(item.furnitureType)) ||
                (item.category === 'tool' &&
                  !item.stackable &&
                  this.game.inventoryQty(item.id) > 0) ||
                false;
              const canAfford = this.game.state.coins >= item.price;
              return `
                <article class="shop-card ${owned ? 'owned' : ''}">
                  <div class="shop-icon ${item.category === 'egg' ? 'shop-egg' : ''}">${
                    item.category === 'egg' && item.eggType
                      ? renderEggSvg(item.eggType, false, 52)
                      : item.icon
                  }</div>
                  <div class="shop-body">
                    <strong>${item.name}</strong>
                    <p>${item.description}</p>
                    <div class="shop-row">
                      <span class="price">${item.price}💰</span>
                      ${
                        owned
                          ? `<span class="owned-tag">Owned</span>`
                          : `<button class="btn primary tiny-btn" data-action="buy" data-id="${item.id}" ${canAfford ? '' : 'disabled'}>Buy</button>`
                      }
                    </div>
                  </div>
                </article>`;
            })
            .join('')}
        </div>
      </section>`;
  }

  private renderGames(): string {
    if (this.activeGame) {
      const def = MINI_GAMES.find((g) => g.id === this.activeGame)!;
      return `
        <section class="panel scroll">
          <header class="panel-head row">
            <div>
              <h2>${def.icon} ${def.name}</h2>
              <p>${def.description}</p>
            </div>
            <button class="btn soft" data-action="close-game">Close</button>
          </header>
          <div id="minigame-root" class="minigame-root"></div>
        </section>`;
    }
    return `
      <section class="panel scroll">
        <header class="panel-head">
          <h2>Mini-Games</h2>
          <p>Play to earn coins for your pets</p>
        </header>
        <div class="game-list">
          ${MINI_GAMES.map(
            (g) => `
            <button class="game-card" data-action="play-game" data-id="${g.id}">
              <span class="game-icon">${g.icon}</span>
              <span>
                <strong>${g.name}</strong>
                <span class="muted">${g.description}</span>
              </span>
              <span class="chevron">›</span>
            </button>`,
          ).join('')}
        </div>
      </section>`;
  }

  private renderPets(): string {
    const { pets, activePetId } = this.game.state;
    return `
      <section class="panel scroll">
        <header class="panel-head">
          <h2>Your Pets</h2>
          <p>${pets.length} companion${pets.length === 1 ? '' : 's'}</p>
        </header>
        <div class="pets-grid">
          ${
            pets.length
              ? pets
                  .map((p) => {
                    const mood = this.game.getMood(p) as Mood;
                    const breed = petBreedLabel(p.species, p.variant);
                    return `
                    <button class="pet-card ${p.id === activePetId ? 'active' : ''}" data-action="select-pet" data-id="${p.id}">
                      <div class="pet-card-art">${renderPetSvg(p.species, p.stage, mood, 100, p.variant)}</div>
                      <strong>${esc(p.name)}</strong>
                      <span class="muted">${breed} · ${p.stage}</span>
                    </button>`;
                  })
                  .join('')
              : `<div class="empty-state compact"><p>No pets yet — hatch an egg!</p></div>`
          }
        </div>
        <div class="danger-zone">
          <button class="btn soft danger" data-action="reset">Reset save</button>
        </div>
      </section>`;
  }

  private renderRoom(): string {
    return `
      <section class="panel scroll">
        <header class="panel-head">
          <h2>Room</h2>
          <p>Pick a background for your pet's home</p>
        </header>
        <div class="room-grid">
          ${Object.values(ROOMS)
            .map((r) => {
              const owned = this.game.state.ownedDecor.includes(r.id);
              const active = this.game.state.activeRoom === r.id;
              return `
                <button class="room-card ${active ? 'active' : ''} ${owned ? '' : 'locked'}"
                  data-action="${owned ? 'set-room' : 'nav'}"
                  data-id="${owned ? r.id : ''}"
                  data-panel="${owned ? '' : 'shop'}"
                  style="--preview:${r.gradient}">
                  <div class="room-preview"></div>
                  <strong>${r.name}</strong>
                  <span class="muted">${owned ? (active ? 'Active' : 'Owned') : `🔒 ${r.price}💰`}</span>
                </button>`;
            })
            .join('')}
        </div>
      </section>`;
  }

  private renderDaily(): string {
    const { streak } = this.game.state.daily;
    const can = this.game.canClaimDaily();
    const nextStreak = can ? streak + 1 : Math.max(streak, 1);
    const treasure = treasureForStreak(can ? nextStreak : Math.max(streak, 1));
    const streakBonus = Math.min(8 * Math.max(0, (can ? nextStreak : streak) - 1), 40);
    const coins = treasure.coins + (can ? streakBonus : Math.min(8 * Math.max(0, streak - 1), 40));
    return `
      <section class="panel scroll">
        <header class="panel-head">
          <h2>Daily Treasure</h2>
          <p>Log in every day for a new chest — keep the streak going!</p>
        </header>
        <div class="daily-card treasure">
          <div class="daily-streak">🔥 ${streak} day streak</div>
          <div class="treasure-hero" aria-hidden="true">${treasure.icon}</div>
          <h3>${can ? treasure.name : 'Treasure claimed'}</h3>
          <p class="muted">${can ? treasure.blurb : 'Come back tomorrow for the next chest.'}</p>
          ${
            can
              ? `<ul class="treasure-loot">
                   <li>+${coins} coins</li>
                   ${treasure.items
                     .map((it) => {
                       const def = SHOP_ITEMS.find((s) => s.id === it.id);
                       return `<li>${def?.icon ?? '🎁'} ${def?.name ?? it.id} ×${it.qty}</li>`;
                     })
                     .join('')}
                 </ul>`
              : ''
          }
          <button class="btn primary" data-action="daily" ${can ? '' : 'disabled'}>
            ${can ? 'Open treasure' : 'Come back tomorrow'}
          </button>
        </div>
        <h3 class="section-label">Treasure rota</h3>
        <div class="treasure-rota">
          ${DAILY_TREASURES.map((t, i) => {
            const dayNum = i + 1;
            const active = can && (nextStreak - 1) % DAILY_TREASURES.length === i;
            return `
              <div class="treasure-chip ${active ? 'active' : ''}">
                <span class="t-icon">${t.icon}</span>
                <span class="t-name">${t.name}</span>
                <span class="t-day">Day ${dayNum}+</span>
              </div>`;
          }).join('')}
        </div>
      </section>`;
  }

  private renderAchievements(): string {
    return `
      <section class="panel scroll">
        <header class="panel-head">
          <h2>Achievements</h2>
          <p>Unlock rewards as you play</p>
        </header>
        <div class="ach-list">
          ${ACHIEVEMENTS.map((a) => {
            const done = !!this.game.state.achievements[a.id];
            return `
              <div class="ach-card ${done ? 'done' : ''}">
                <span class="ach-icon">${a.icon}</span>
                <div>
                  <strong>${a.name}</strong>
                  <p class="muted">${a.description}</p>
                </div>
                <span class="ach-reward">${done ? '✓' : `+${a.reward}`}</span>
              </div>`;
          }).join('')}
        </div>
      </section>`;
  }

  private formatChance(n: number): string {
    if (n >= 10) return `${n.toFixed(1)}%`;
    if (n >= 1) return `${n.toFixed(2)}%`;
    return `${n.toFixed(2)}%`;
  }

  private ownedBreedKeys(): Set<string> {
    return new Set(
      this.game.state.pets.map((p) => `${p.species}-${p.variant ?? 'classic'}`),
    );
  }

  private patchBookOwned(): void {
    const ownedKeys = this.ownedBreedKeys();
    this.root.querySelectorAll('.codex-page[data-breed]').forEach((node) => {
      const el = node as HTMLElement;
      const id = el.dataset.breed!;
      const owned = ownedKeys.has(id);
      el.classList.toggle('owned', owned);
      const art = el.querySelector('.codex-art');
      art?.classList.toggle('silhouetted', !owned);
      const badge = el.querySelector('.codex-owned, .codex-missing');
      if (badge) {
        badge.className = owned ? 'codex-owned' : 'codex-missing';
        badge.textContent = owned ? 'Caught' : 'Not hatched yet';
      }
    });
  }

  private renderBook(): string {
    const codex = getPetCodex();
    const ownedKeys = this.ownedBreedKeys();
    const rarityLabel: Record<string, string> = {
      ultra: 'Ultra Rare',
      rare: 'Rare',
      uncommon: 'Uncommon',
      common: 'Common',
    };

    return `
      <section class="panel scroll book-panel">
        <header class="panel-head">
          <h2>Pet Book</h2>
          <p>Every color morph — bunnies, pups, kits & more. Rarest on top · odds assume a random egg.</p>
        </header>
        <div class="codex-book" aria-label="Pet rarity book">
          ${codex
            .map((entry, i) => {
              const owned = ownedKeys.has(entry.id);
              const mood = 'happy' as Mood;
              return `
              <article class="codex-page rarity-${entry.rarity} ${owned ? 'owned' : ''}" data-breed="${entry.id}">
                <div class="codex-rank">#${i + 1}</div>
                <div class="codex-art ${owned ? '' : 'silhouetted'}">
                  ${renderPetSvg(entry.species, 'adult', mood, 96, entry.variant)}
                </div>
                <div class="codex-body">
                  <div class="codex-title-row">
                    <strong>${esc(entry.name)}</strong>
                    <span class="codex-tier">${rarityLabel[entry.rarity]}</span>
                  </div>
                  <p class="codex-chance">${this.formatChance(entry.overallChance)} overall</p>
                  <p class="muted tiny">${esc(entry.personality)}</p>
                  <ul class="codex-eggs">
                    ${entry.byEgg
                      .slice()
                      .sort((a, b) => b.chance - a.chance)
                      .map(
                        (e) =>
                          `<li><span>${esc(e.eggName)}</span><span class="pct">${this.formatChance(e.chance)}</span></li>`,
                      )
                      .join('')}
                  </ul>
                  ${owned ? '<span class="codex-owned">Caught</span>' : '<span class="codex-missing">Not hatched yet</span>'}
                </div>
              </article>`;
            })
            .join('')}
        </div>
      </section>`;
  }

  render(): void {
    const prevScroll = this.root.querySelector('.panel.scroll, .stage') as HTMLElement | null;
    const scrollTop = prevScroll?.scrollTop ?? 0;
    this.lastToastHtml = '';

    let body = '';
    switch (this.panel) {
      case 'home':
        body = this.renderHome();
        break;
      case 'care':
        body = this.renderCare();
        break;
      case 'bathroom':
        body = this.renderBathroom();
        break;
      case 'kitchen':
        body = this.renderKitchen();
        break;
      case 'shop':
        body = this.renderShop();
        break;
      case 'games':
        body = this.renderGames();
        break;
      case 'eggs':
        body = this.renderEggs();
        break;
      case 'pets':
        body = this.renderPets();
        break;
      case 'room':
        body = this.renderRoom();
        break;
      case 'daily':
        body = this.renderDaily();
        break;
      case 'achievements':
        body = this.renderAchievements();
        break;
      case 'book':
        body = this.renderBook();
        break;
      default:
        body = this.renderHome();
    }

    const wasGame = this.activeGame && this.cleanupGame;
    this.root.innerHTML = this.shell(body);

    const nextScroll = this.root.querySelector('.panel.scroll, .stage') as HTMLElement | null;
    if (nextScroll && scrollTop > 0) {
      nextScroll.scrollTop = scrollTop;
      // Restore again after layout so mobile scroll doesn't jump back
      requestAnimationFrame(() => {
        nextScroll.scrollTop = scrollTop;
      });
    }

    if (
      (this.panel === 'home' && this.root.querySelector('.living-room') && !this.decorateMode) ||
      (this.panel === 'bathroom' && this.bathOverlay === 'none' && this.root.querySelector('.bath-floor'))
    ) {
      this.startWalking();
    } else if (this.walkRaf) {
      window.cancelAnimationFrame(this.walkRaf);
      this.walkRaf = 0;
    }

    if (this.activeGame && this.panel === 'games') {
      const mount = this.root.querySelector('#minigame-root') as HTMLElement | null;
      if (mount && !wasGame) {
        this.cleanupGame = mountMiniGame(this.activeGame, mount, (result) => {
          this.game.recordGamePlayed();
          this.game.addCoins(result.coins, result.message);
          sfx.win(this.sound());
          this.closeGame();
          this.render();
        });
      }
    }
  }
}
