export type MiniGameId = 'memory' | 'catch' | 'rhythm';

export interface MiniGameResult {
  coins: number;
  score: number;
  message: string;
}

export interface MiniGameDef {
  id: MiniGameId;
  name: string;
  description: string;
  icon: string;
}

export const MINI_GAMES: MiniGameDef[] = [
  {
    id: 'memory',
    name: 'Memory Match',
    description: 'Flip cards and match pet pairs',
    icon: '🃏',
  },
  {
    id: 'catch',
    name: 'Snack Catch',
    description: 'Catch falling treats, dodge rocks',
    icon: '🍬',
  },
  {
    id: 'rhythm',
    name: 'Happy Hop',
    description: 'Tap in time with the beat',
    icon: '🎵',
  },
];

const FACES = ['🐰', '🐶', '🐱', '🐦', '🐉', '🦊', '🍓', '⭐'];

export function mountMemoryGame(
  root: HTMLElement,
  onDone: (result: MiniGameResult) => void,
): () => void {
  const pairs = FACES.slice(0, 6);
  const cards = [...pairs, ...pairs]
    .map((face, i) => ({ id: i, face, flipped: false, matched: false }))
    .sort(() => Math.random() - 0.5);

  let first: number | null = null;
  let lock = false;
  let matches = 0;
  let moves = 0;
  const started = Date.now();

  const render = () => {
    root.innerHTML = `
      <div class="mg-wrap">
        <div class="mg-hud"><span>Moves: ${moves}</span><span>Pairs: ${matches}/6</span></div>
        <div class="memory-grid">
          ${cards
            .map(
              (c, i) => `
            <button class="memory-card ${c.flipped || c.matched ? 'flipped' : ''} ${c.matched ? 'matched' : ''}" data-i="${i}" ${c.matched ? 'disabled' : ''}>
              <span class="card-back">?</span>
              <span class="card-front">${c.face}</span>
            </button>`,
            )
            .join('')}
        </div>
      </div>`;
  };

  const finish = () => {
    const secs = Math.max(1, Math.round((Date.now() - started) / 1000));
    const score = Math.max(10, 120 - moves * 4 - secs);
    const coins = Math.max(8, Math.round(score / 4));
    onDone({
      coins,
      score,
      message: `Matched in ${moves} moves! +${coins} coins`,
    });
  };

  const onClick = (e: Event) => {
    const btn = (e.target as HTMLElement).closest('button[data-i]') as HTMLButtonElement | null;
    if (!btn || lock) return;
    const i = Number(btn.dataset.i);
    const card = cards[i];
    if (!card || card.flipped || card.matched) return;

    card.flipped = true;
    moves += first === null ? 0 : 0;
    if (first === null) {
      first = i;
      render();
      return;
    }

    moves += 1;
    const a = cards[first]!;
    const b = card;
    render();

    if (a.face === b.face) {
      a.matched = true;
      b.matched = true;
      matches += 1;
      first = null;
      render();
      if (matches >= 6) window.setTimeout(finish, 400);
    } else {
      lock = true;
      window.setTimeout(() => {
        a.flipped = false;
        b.flipped = false;
        first = null;
        lock = false;
        render();
      }, 650);
    }
  };

  render();
  root.addEventListener('click', onClick);
  return () => root.removeEventListener('click', onClick);
}

export function mountCatchGame(
  root: HTMLElement,
  onDone: (result: MiniGameResult) => void,
): () => void {
  let score = 0;
  let lives = 3;
  let basket = 50;
  let running = true;
  const items: { x: number; y: number; good: boolean; id: number }[] = [];
  let idSeq = 0;
  let spawnAcc = 0;
  let last = performance.now();
  let raf = 0;

  root.innerHTML = `
    <div class="mg-wrap">
      <div class="mg-hud"><span>Score: <b id="cg-score">0</b></span><span>Lives: <b id="cg-lives">3</b></span></div>
      <div class="catch-arena" id="cg-arena">
        <div class="catch-basket" id="cg-basket"></div>
      </div>
      <p class="mg-hint">Move mouse / finger to catch treats</p>
    </div>`;

  const arena = root.querySelector('#cg-arena') as HTMLElement;
  const basketEl = root.querySelector('#cg-basket') as HTMLElement;
  const scoreEl = root.querySelector('#cg-score') as HTMLElement;
  const livesEl = root.querySelector('#cg-lives') as HTMLElement;

  const setBasket = (clientX: number) => {
    const rect = arena.getBoundingClientRect();
    const pct = ((clientX - rect.left) / rect.width) * 100;
    basket = Math.max(8, Math.min(92, pct));
    basketEl.style.left = `${basket}%`;
  };

  const onPointer = (e: PointerEvent) => setBasket(e.clientX);
  arena.addEventListener('pointermove', onPointer);
  arena.addEventListener('pointerdown', onPointer);

  const end = () => {
    running = false;
    cancelAnimationFrame(raf);
    const coins = Math.max(5, Math.round(score / 3));
    onDone({ coins, score, message: `Caught score ${score}! +${coins} coins` });
  };

  const loop = (t: number) => {
    if (!running) return;
    const dt = Math.min(0.05, (t - last) / 1000);
    last = t;
    spawnAcc += dt;
    if (spawnAcc > 0.55) {
      spawnAcc = 0;
      items.push({
        x: 10 + Math.random() * 80,
        y: -5,
        good: Math.random() > 0.28,
        id: idSeq++,
      });
    }

    for (const it of items) {
      it.y += (it.good ? 38 : 46) * dt;
    }

    // collisions
    for (let i = items.length - 1; i >= 0; i--) {
      const it = items[i]!;
      if (it.y > 88 && it.y < 98 && Math.abs(it.x - basket) < 12) {
        if (it.good) score += 5;
        else {
          lives -= 1;
          score = Math.max(0, score - 3);
        }
        items.splice(i, 1);
      } else if (it.y > 105) {
        if (it.good) lives -= 1;
        items.splice(i, 1);
      }
    }

    scoreEl.textContent = String(score);
    livesEl.textContent = String(lives);

    arena.querySelectorAll('.catch-item').forEach((n) => n.remove());
    for (const it of items) {
      const el = document.createElement('div');
      el.className = `catch-item ${it.good ? 'good' : 'bad'}`;
      el.style.left = `${it.x}%`;
      el.style.top = `${it.y}%`;
      el.textContent = it.good ? '🍬' : '🪨';
      arena.appendChild(el);
    }

    if (lives <= 0 || score >= 80) {
      end();
      return;
    }
    raf = requestAnimationFrame(loop);
  };

  raf = requestAnimationFrame(loop);

  // safety timeout
  const timer = window.setTimeout(() => {
    if (running) end();
  }, 45000);

  return () => {
    running = false;
    cancelAnimationFrame(raf);
    clearTimeout(timer);
    arena.removeEventListener('pointermove', onPointer);
    arena.removeEventListener('pointerdown', onPointer);
  };
}

export function mountRhythmGame(
  root: HTMLElement,
  onDone: (result: MiniGameResult) => void,
): () => void {
  const beats = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => 900 + i * 700 + (i % 3 === 0 ? 120 : 0));
  let idx = 0;
  let score = 0;
  let hits = 0;
  let running = true;
  const started = performance.now();

  root.innerHTML = `
    <div class="mg-wrap">
      <div class="mg-hud"><span>Score: <b id="rg-score">0</b></span><span>Beat ${idx + 1}/${beats.length}</span></div>
      <div class="rhythm-arena">
        <div class="rhythm-lane"><div class="rhythm-target"></div><div class="rhythm-note" id="rg-note"></div></div>
        <button class="btn primary rhythm-hit" id="rg-hit">TAP</button>
      </div>
      <p class="mg-hint">Tap when the note hits the circle</p>
    </div>`;

  const note = root.querySelector('#rg-note') as HTMLElement;
  const scoreEl = root.querySelector('#rg-score') as HTMLElement;
  const hitBtn = root.querySelector('#rg-hit') as HTMLButtonElement;
  const hud = root.querySelector('.mg-hud') as HTMLElement;

  let raf = 0;
  let lastWindow = false;

  const finish = () => {
    running = false;
    cancelAnimationFrame(raf);
    const coins = Math.max(6, hits * 4 + Math.round(score / 10));
    onDone({
      coins,
      score,
      message: `Hit ${hits}/${beats.length}! +${coins} coins`,
    });
  };

  const loop = (t: number) => {
    if (!running) return;
    const elapsed = t - started;
    const target = beats[idx] ?? 0;
    const dist = target - elapsed;
    // note travels from top: map dist 600→0 to translate
    const progress = 1 - Math.min(1, Math.max(0, dist / 600));
    note.style.transform = `translate(-50%, ${progress * 140}px) scale(${0.7 + progress * 0.4})`;
    note.style.opacity = dist < -250 ? '0.2' : '1';
    lastWindow = Math.abs(dist) < 140;

    if (dist < -280) {
      idx += 1;
      hud.innerHTML = `<span>Score: <b id="rg-score">${score}</b></span><span>Beat ${Math.min(idx + 1, beats.length)}/${beats.length}</span>`;
      if (idx >= beats.length) {
        finish();
        return;
      }
    }
    raf = requestAnimationFrame(loop);
  };

  const onHit = () => {
    if (!running) return;
    const elapsed = performance.now() - started;
    const target = beats[idx] ?? 0;
    const err = Math.abs(target - elapsed);
    if (err < 140) {
      const pts = err < 50 ? 20 : err < 90 ? 12 : 6;
      score += pts;
      hits += 1;
      idx += 1;
      note.classList.add('hit-flash');
      window.setTimeout(() => note.classList.remove('hit-flash'), 200);
      hud.innerHTML = `<span>Score: <b id="rg-score">${score}</b></span><span>Beat ${Math.min(idx + 1, beats.length)}/${beats.length}</span>`;
      if (idx >= beats.length) finish();
    } else if (lastWindow) {
      // near miss already handled
    } else {
      score = Math.max(0, score - 2);
      scoreEl.textContent = String(score);
    }
  };

  hitBtn.addEventListener('click', onHit);
  const onKey = (e: KeyboardEvent) => {
    if (e.code === 'Space' || e.key === 'Enter') {
      e.preventDefault();
      onHit();
    }
  };
  window.addEventListener('keydown', onKey);
  raf = requestAnimationFrame(loop);

  return () => {
    running = false;
    cancelAnimationFrame(raf);
    hitBtn.removeEventListener('click', onHit);
    window.removeEventListener('keydown', onKey);
  };
}

export function mountMiniGame(
  id: MiniGameId,
  root: HTMLElement,
  onDone: (result: MiniGameResult) => void,
): () => void {
  if (id === 'memory') return mountMemoryGame(root, onDone);
  if (id === 'catch') return mountCatchGame(root, onDone);
  return mountRhythmGame(root, onDone);
}
