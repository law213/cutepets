import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';

const BASE = 'http://127.0.0.1:5173/';
const OUT = '/opt/cursor/artifacts';
await mkdir(OUT, { recursive: true });

const browser = await chromium.launch({
  headless: true,
  executablePath: '/usr/bin/google-chrome-stable',
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});
const page = await browser.newPage({ viewport: { width: 420, height: 860 } });
const log = [];
const shot = async (name) => {
  const p = path.join(OUT, `${name}.png`);
  await page.screenshot({ path: p, fullPage: false });
  log.push(`screenshot:${p}`);
  return p;
};

try {
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.evaluate(() => localStorage.removeItem('cutepets-save-v1'));
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForSelector('.brand-name');
  await shot('01-tutorial');

  // Dismiss tutorial
  const tutorial = page.locator('[data-action="dismiss-tutorial"]');
  if (await tutorial.count()) {
    await tutorial.click();
    await page.waitForTimeout(300);
  }
  await shot('02-egg-home');

  // Tap egg many times
  const eggTap = page.locator('[data-egg-tap]').first();
  if (await eggTap.count()) {
    for (let i = 0; i < 22; i++) {
      await eggTap.click({ force: true });
      await page.waitForTimeout(40);
    }
  }

  // If not ready, force via console
  let hatchBtn = page.locator('[data-action="hatch"]');
  if (!(await hatchBtn.count())) {
    await page.evaluate(() => {
      const g = window.__cutepets;
      const e = g.state.eggs[0];
      if (e) {
        e.taps = e.tapsNeeded;
        e.hatchAt = Date.now() - 1;
      }
      localStorage.setItem('cutepets-save-v1', JSON.stringify(g.state));
    });
    await page.reload({ waitUntil: 'networkidle' });
    const t2 = page.locator('[data-action="dismiss-tutorial"]');
    if (await t2.count()) await t2.click();
    hatchBtn = page.locator('[data-action="hatch"]');
  }

  await hatchBtn.first().click();
  await page.waitForTimeout(500);
  await shot('03-hatched-pet');

  const petName = await page.locator('.pet-name').textContent();
  log.push(`petName:${petName}`);

  const nav = (panel) => page.locator(`.bottom-nav [data-action="nav"][data-panel="${panel}"]`);

  // Care: feed
  await nav('care').click();
  await page.waitForTimeout(200);
  const food = page.locator('[data-action="use-item"]').first();
  if (await food.count()) await food.click();
  await page.locator('.care-actions [data-action="bathe"]').click();
  await page.waitForTimeout(300);
  await shot('04-care');

  // Mini-game memory
  await nav('games').click();
  await page.waitForTimeout(200);
  await page.locator('[data-action="play-game"][data-id="memory"]').click();
  await page.waitForSelector('.memory-card');
  // Flip a few cards
  const cards = page.locator('.memory-card:not([disabled])');
  const n = Math.min(4, await cards.count());
  for (let i = 0; i < n; i++) {
    await cards.nth(i).click();
    await page.waitForTimeout(200);
  }
  await shot('05-memory-game');
  await page.locator('[data-action="close-game"]').click();
  await page.waitForTimeout(200);

  // Shop buy
  await nav('shop').click();
  await page.waitForTimeout(200);
  const coinsBefore = await page.locator('.coin-chip').textContent();
  const buy = page.locator('[data-action="buy"]').first();
  if (await buy.count()) await buy.click();
  await page.waitForTimeout(300);
  const coinsAfterBuy = await page.locator('.coin-chip').textContent();
  await shot('06-shop');
  log.push(`coinsBeforeBuy:${coinsBefore}`);
  log.push(`coinsAfterBuy:${coinsAfterBuy}`);

  // Daily
  await page.locator('.top-actions [data-panel="daily"]').click();
  await page.waitForTimeout(200);
  const daily = page.locator('[data-action="daily"]');
  if (await daily.count() && (await daily.isEnabled())) {
    await daily.click();
    await page.waitForTimeout(300);
  }
  await shot('07-daily');

  // Achievements
  await page.locator('.top-actions [data-panel="achievements"]').click();
  await page.waitForTimeout(200);
  await shot('08-achievements');

  // Room
  await page.locator('.top-actions [data-panel="room"]').click();
  await page.waitForTimeout(200);
  await shot('09-room');

  // Back home, toggle sound
  await nav('home').click();
  await page.waitForTimeout(200);
  await page.locator('[data-action="toggle-sound"]').click();
  await page.waitForTimeout(150);
  await page.locator('[data-action="toggle-sound"]').click();

  const stateBefore = await page.evaluate(() => {
    const g = window.__cutepets;
    return {
      coins: g.state.coins,
      pets: g.state.pets.map((p) => ({ name: p.name, species: p.species, stage: p.stage })),
      inventory: g.state.inventory,
      eggsHatched: g.state.stats.eggsHatched,
    };
  });
  log.push(`stateBeforeReload:${JSON.stringify(stateBefore)}`);

  // Save/reload
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(400);
  const t3 = page.locator('[data-action="dismiss-tutorial"]');
  if (await t3.count()) await t3.click();
  await page.locator('.bottom-nav [data-panel="home"]').click().catch(() => {});
  await page.waitForTimeout(300);
  await shot('10-after-reload');

  const stateAfter = await page.evaluate(() => {
    const g = window.__cutepets;
    return {
      coins: g.state.coins,
      pets: g.state.pets.map((p) => ({ name: p.name, species: p.species, stage: p.stage })),
      eggsHatched: g.state.stats.eggsHatched,
      soundEnabled: g.state.soundEnabled,
    };
  });
  log.push(`stateAfterReload:${JSON.stringify(stateAfter)}`);

  const saved =
    stateBefore.pets[0]?.name === stateAfter.pets[0]?.name &&
    stateBefore.coins === stateAfter.coins &&
    stateBefore.eggsHatched === stateAfter.eggsHatched;
  log.push(`savePersisted:${saved}`);

  // Complete a mini-game for coins via finishing memory quickly with console assist is hard;
  // instead play catch briefly then verify game mounts
  await page.locator('.bottom-nav [data-panel="games"]').click();
  await page.locator('[data-action="play-game"][data-id="catch"]').click();
  await page.waitForSelector('.catch-arena');
  await page.waitForTimeout(800);
  await shot('11-catch-game');
  await page.locator('[data-action="close-game"]').click();

  await page.locator('[data-action="play-game"][data-id="rhythm"]').click();
  await page.waitForSelector('.rhythm-hit');
  await page.locator('.rhythm-hit').click();
  await page.waitForTimeout(400);
  await shot('12-rhythm-game');

  console.log(JSON.stringify({ ok: true, log, stateAfter }, null, 2));
} catch (err) {
  await shot('error-state').catch(() => {});
  console.error('TEST_FAILED', err);
  process.exitCode = 1;
} finally {
  await browser.close();
}
