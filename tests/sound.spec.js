// @ts-check
import { test, expect } from '@playwright/test';
import { cardBack, openCard, openCards } from './helpers.js';

const soundToggle = (page) => page.getByRole('button', { name: /🔊/ });

test('Звук выключен по умолчанию и переключается кнопкой 🔊', async ({ page }) => {
  await page.goto('/');
  await expect(soundToggle(page)).toHaveAttribute('aria-pressed', 'false');

  await soundToggle(page).click();
  await expect(soundToggle(page)).toHaveAttribute('aria-pressed', 'true');

  await soundToggle(page).click();
  await expect(soundToggle(page)).toHaveAttribute('aria-pressed', 'false');
});

/**
 * Слушает границу Web Audio: считает каждый запущенный источник звука.
 * Так тест «слышит» страницу, не заглядывая в её код.
 */
async function listenToSpeakers(page) {
  await page.addInitScript(() => {
    window.__soundsPlayed = 0;
    // Источники вроде AudioBufferSourceNode объявляют собственный start, поэтому слушаем каждый.
    const sources = [AudioScheduledSourceNode, AudioBufferSourceNode, OscillatorNode, ConstantSourceNode];
    for (const { prototype } of sources) {
      if (!Object.hasOwn(prototype, 'start')) continue;
      const start = prototype.start;
      prototype.start = function (...args) {
        window.__soundsPlayed++;
        return start.apply(this, args);
      };
    }
  });
  return () => page.evaluate(() => window.__soundsPlayed);
}

test('Пока звук выключен, Приглашение молчит', async ({ page }) => {
  const soundsPlayed = await listenToSpeakers(page);
  await page.goto('/');

  await openCards(page);
  await expect(page.getByText('Джекпот! Жду тебя за главным столом')).toBeVisible();

  expect(await soundsPlayed()).toBe(0);
});

test('Со включённым звуком переворот Карты и финал звучат', async ({ page }) => {
  const soundsPlayed = await listenToSpeakers(page);
  await page.goto('/');
  await soundToggle(page).click();

  await openCard(page, 'когда');
  await expect.poll(soundsPlayed).toBeGreaterThan(0);

  const afterFlip = await soundsPlayed();
  await openCard(page, 'где');
  await expect.poll(soundsPlayed).toBeGreaterThan(afterFlip);

  const beforeFinale = await soundsPlayed();
  await openCard(page, 'дресс-код');
  await expect(page.getByText('Джекпот! Жду тебя за главным столом')).toBeVisible();
  // Финал звучит сверх щелчка последней Карты: звон фишек.
  await expect.poll(soundsPlayed).toBeGreaterThan(beforeFinale + 1);
});

/** Сколько звуков прозвучит, если с включённым звуком открыть последнюю Карту действием `open`. */
async function soundsOfLastCard(page, open) {
  const soundsPlayed = await listenToSpeakers(page);
  await page.goto('/');
  await openCards(page, { cards: ['когда', 'где'] });
  await soundToggle(page).click();
  await open(cardBack(page, 'дресс-код'));
  await expect(page.getByText('Джекпот! Жду тебя за главным столом')).toBeVisible();
  return soundsPlayed();
}

test('Двойной клик по последней Карте звучит так же, как одиночный: финал не повторяется', async ({ context }) => {
  const single = await context.newPage();
  const double = await context.newPage();

  const once = await soundsOfLastCard(single, (back) => back.click());
  const twice = await soundsOfLastCard(double, (back) => back.dblclick());

  expect(once).toBeGreaterThan(0);
  expect(twice).toBe(once);
});

test('Приглашение не загружает аудиофайлы', async ({ page }) => {
  const audioRequests = [];
  page.on('request', (req) => {
    if (req.resourceType() === 'media' || /\.(mp3|wav|ogg|m4a|aac|flac|webm)(\?|$)/i.test(req.url())) audioRequests.push(req.url());
  });
  await page.goto('/');
  await soundToggle(page).click();
  await openCards(page);
  await expect(page.getByText('Джекпот! Жду тебя за главным столом')).toBeVisible();

  expect(audioRequests).toEqual([]);
});
