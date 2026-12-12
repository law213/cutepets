import { sfx } from '../audio/sounds';
import { renderEggSvg, renderPetSvg } from '../art/petSvg';
import {
  ACHIEVEMENTS,
  DAILY_TREASURES,
  DRAGON_VARIANTS,
  EGGS,
  HUNGER_THOUGHTS,
  ROOMS,
  SHOP_ITEMS,
  SPECIES,
  STAGE_THRESHOLDS,
  getPetCodex,
  petBreedLabel,
  treasureForStreak,
} from '../game/data';
import type { GameEngine } from '../game/engine';
import type { Egg, Mood, PanelId, Pet, ShopItem } from '../game/types';
import { MINI_GAMES, mountMiniGame, type MiniGameId } from '../minigames/games';

type WalkState = { x: number; y: number; vx: number; facing: 1 | -1; bob: number };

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

  constructor(root: HTMLElement, game: GameEngine) {
    this.root = root;
    this.game = game;
    this.game.subscribe(() => {
      // Avoid wiping in-progress mini-games on toast/coin updates
      if (this.activeGame && this.panel === 'games') {
        this.patchChrome();
        return;
      }
      // Keep living-room walkers mounted; only refresh overlays/chrome
      if (this.panel === 'home' && this.root.querySelector('.living-room')) {
        this.patchChrome();
        this.patchLivingRoom();
        return;
      }
      this.render();
    });
    this.root.addEventListener('click', (e) => this.onClick(e));
    this.root.addEventListener('pointerdown', (e) => this.onPointer(e));
    window.setInterval(() => this.game.tick(), 1000);
    this.render();
  }

  private patchChrome(): void {
    const coin = this.root.querySelector('.coin-chip');
    if (coin) coin.textContent = `${this.game.state.coins} 💰`;
    const toasts = this.root.querySelector('.toasts');
    if (toasts) {
      toasts.innerHTML = this.game.toasts
        .map((t) => `<div class="toast ${t.kind ?? 'info'}">${esc(t.message)}</div>`)
        .join('');
    }
  }

  private sound() {
    return this.game.state.soundEnabled;
  }

  private onPointer(e: Event) {
    const t = (e.target as HTMLElement).closest('[data-egg-tap]') as HTMLElement | null;
    if (!t) return;
    const id = t.dataset.eggTap!;
    this.game.tapEgg(id);
    sfx.tap(this.sound());
    t.classList.add('tapped');
    window.setTimeout(() => t.classList.remove('tapped'), 150);
  }

  private onClick(e: Event) {
    const el = (e.target as HTMLElement).closest('[data-action]') as HTMLElement | null;
    if (!el) return;
    e.stopPropagation();
    const action = el.dataset.action!;
    const id = el.dataset.id;

    switch (action) {
      case 'nav':
        sfx.click(this.sound());
        this.closeGame();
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
          this.panel = 'home';
        }
        break;
      case 'use-item':
        if (id && this.game.useItem(id)) {
          const item = SHOP_ITEMS.find((i) => i.id === id);
          if (item?.category === 'food') sfx.feed(this.sound());
          else if (item?.category === 'toy') sfx.play(this.sound());
          else sfx.click(this.sound());
        }
        break;
      case 'bathe':
        if (this.game.bathe(id)) sfx.clean(this.sound());
        break;
      case 'sleep':
        if (this.game.putToSleep()) sfx.sleep(this.sound());
        break;
      case 'scoop':
        if (id && this.game.scoopMess(id)) sfx.scoop(this.sound());
        break;
      case 'buy':
        if (id && this.game.buyItem(id)) sfx.buy(this.sound());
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
            .map((t) => `<div class="toast ${t.kind ?? 'info'}">${esc(t.message)}</div>`)
            .join('')}
        </div>

        ${!this.game.state.tutorialDone ? this.tutorialOverlay(pet) : ''}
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

  private startWalking(): void {
    if (this.walkRaf) return;
    let last = performance.now();
    const step = (now: number) => {
      if (this.panel !== 'home' || !this.root.querySelector('.living-room')) {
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
        const el = this.root.querySelector(`[data-room-pet="${pet.id}"]`) as HTMLElement | null;
        if (!el) continue;
        const art = el.querySelector('.room-pet-art') as HTMLElement | null;
        if (pet.isSleeping) {
          el.style.transform = 'translate(-50%, -100%)';
          if (art) art.style.transform = `scaleX(${w.facing})`;
          el.classList.add('is-sleeping');
          continue;
        }
        el.classList.remove('is-sleeping');
        w.x += w.vx * dt * 18;
        w.bob += dt * 6;
        if (w.x < 8) {
          w.x = 8;
          w.vx = Math.abs(w.vx);
          w.facing = 1;
        } else if (w.x > 92) {
          w.x = 92;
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

  private messMarkup(): string {
    return this.game.state.messes
      .map(
        (m) => `
      <button
        class="floor-mess"
        data-action="scoop"
        data-id="${m.id}"
        style="left:${m.x}%; top:${m.y}%"
        title="${this.game.hasScooper() ? 'Scoop it up' : 'Need a Poop Scooper!'}"
      >
        <span class="mess-pile" aria-hidden="true"></span>
      </button>`,
      )
      .join('');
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
          <button class="btn soft" data-action="bathe" data-id="${pet.id}">Bath</button>
          <button class="btn soft" data-action="sleep">${pet.isSleeping ? 'Wake' : 'Sleep'}</button>
          <button class="btn primary" data-action="nav" data-panel="games">Play</button>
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

    // Sync pet nodes (add/remove without full remount when possible)
    const floor = this.root.querySelector('.living-floor');
    if (floor) {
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
        // Refresh overlays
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

      // Refresh messes
      floor.querySelectorAll('.floor-mess').forEach((n) => n.remove());
      floor.insertAdjacentHTML('beforeend', this.messMarkup());
    }

    const banner = this.root.querySelector('.mess-banner');
    const messCount = this.game.state.messes.length;
    const hasScooper = this.game.hasScooper();
    if (banner) {
      if (messCount === 0) {
        banner.classList.add('hidden');
      } else {
        banner.classList.remove('hidden');
        banner.innerHTML = hasScooper
          ? `<span>💩 ${messCount} mess${messCount > 1 ? 'es' : ''} — tap to scoop</span>`
          : `<span>💩 ${messCount} mess${messCount > 1 ? 'es' : ''} — buy a Poop Scooper!</span>
             <button class="btn tiny primary" data-action="nav" data-panel="shop">Shop</button>`;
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
    const messCount = this.game.state.messes.length;
    const hasScooper = this.game.hasScooper();

    return `
      <section class="panel home living">
        <div class="mess-banner ${messCount ? '' : 'hidden'}">
          ${
            messCount
              ? hasScooper
                ? `<span>💩 ${messCount} mess${messCount > 1 ? 'es' : ''} — tap to scoop</span>`
                : `<span>💩 ${messCount} mess${messCount > 1 ? 'es' : ''} — buy a Poop Scooper!</span>
                   <button class="btn tiny primary" data-action="nav" data-panel="shop">Shop</button>`
              : ''
          }
        </div>
        <div class="living-room" aria-label="Living room">
          <div class="living-wall">
            <div class="living-window"></div>
            <div class="living-shelf"></div>
            <div class="living-plant"></div>
          </div>
          <div class="living-floor">
            <div class="living-rug"></div>
            <div class="living-couch" aria-hidden="true"></div>
            ${pets.map((p) => this.roomPetMarkup(p, active.id)).join('')}
            ${this.messMarkup()}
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

  private renderCare(): string {
    const pet = this.game.getActivePet();
    if (!pet) {
      return `<section class="panel scroll"><div class="empty-state"><p>Hatch a pet first.</p></div></section>`;
    }
    const foods = SHOP_ITEMS.filter((i) => i.category === 'food');
    const toys = SHOP_ITEMS.filter((i) => i.category === 'toy');
    const meds = SHOP_ITEMS.filter((i) => i.category === 'medicine');

    const itemBtn = (item: ShopItem) => {
      const qty = this.game.inventoryQty(item.id);
      return `
        <button class="inv-item ${qty ? '' : 'empty'}" data-action="use-item" data-id="${item.id}" ${qty ? '' : 'disabled'}>
          <span class="inv-icon">${item.icon}</span>
          <span class="inv-name">${item.name}</span>
          <span class="inv-qty">×${qty}</span>
          <span class="inv-desc">${item.description}</span>
        </button>`;
    };

    return `
      <section class="panel scroll">
        <header class="panel-head">
          <h2>Care for ${esc(pet.name)}</h2>
          <p>${
            pet.isSleeping
              ? 'Sleeping — wake them to care.'
              : pet.species === 'drago'
                ? DRAGON_VARIANTS[pet.variant ?? 'classic']!.personality
                : SPECIES[pet.species]!.personality
          }</p>
        </header>
        <div class="care-actions">
          <button class="btn soft wide" data-action="bathe">🛁 Bathe (+clean)</button>
          <button class="btn soft wide" data-action="sleep">${pet.isSleeping ? '☀️ Wake up' : '😴 Put to sleep'}</button>
        </div>
        <h3 class="section-label">Food</h3>
        <div class="inv-grid">${foods.map(itemBtn).join('')}</div>
        <h3 class="section-label">Toys</h3>
        <div class="inv-grid">${toys.map(itemBtn).join('')}</div>
        <h3 class="section-label">Medicine</h3>
        <div class="inv-grid">${meds.map(itemBtn).join('')}</div>
        <p class="muted center tiny">Out of items? Visit the shop.</p>
      </section>`;
  }

  private renderShop(): string {
    const tabs: { id: typeof this.shopTab; label: string }[] = [
      { id: 'food', label: 'Food' },
      { id: 'toy', label: 'Toys' },
      { id: 'medicine', label: 'Meds' },
      { id: 'tool', label: 'Tools' },
      { id: 'decor', label: 'Rooms' },
      { id: 'egg', label: 'Eggs' },
    ];
    const items = SHOP_ITEMS.filter((i) => i.category === this.shopTab);
    return `
      <section class="panel scroll">
        <header class="panel-head">
          <h2>Shop</h2>
          <p>Spend coins on treats, toys, tools, rooms & eggs</p>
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

  private renderBook(): string {
    const codex = getPetCodex();
    const ownedKeys = new Set(
      this.game.state.pets.map((p) =>
        p.species === 'drago' ? `drago-${p.variant ?? 'classic'}` : p.species,
      ),
    );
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
          <p>Rarest at the top · most common at the bottom. Odds assume a random egg type.</p>
        </header>
        <div class="codex-book" aria-label="Pet rarity book">
          ${codex
            .map((entry, i) => {
              const owned = ownedKeys.has(entry.id);
              const mood = 'happy' as Mood;
              return `
              <article class="codex-page rarity-${entry.rarity} ${owned ? 'owned' : ''}">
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
    let body = '';
    switch (this.panel) {
      case 'home':
        body = this.renderHome();
        break;
      case 'care':
        body = this.renderCare();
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

    if (this.panel === 'home' && this.root.querySelector('.living-room')) {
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
