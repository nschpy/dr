// @ts-check
import { test, expect } from '@playwright/test';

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

const openCard = (page, n) => page.getByRole('button', { name: `Открыть карту ${n}` }).click();

test('Пока звук выключен, Приглашение молчит', async ({ page }) => {
  const soundsPlayed = await listenToSpeakers(page);
  await page.goto('/');

  for (const n of [1, 2, 3]) await openCard(page, n);
  await expect(page.getByText('BLACKJACK! 21')).toBeVisible();

  expect(await soundsPlayed()).toBe(0);
});

test('Со включённым звуком переворот Карты и финал звучат', async ({ page }) => {
  const soundsPlayed = await listenToSpeakers(page);
  await page.goto('/');
  await soundToggle(page).click();

  await openCard(page, 1);
  await expect.poll(soundsPlayed).toBeGreaterThan(0);

  const afterFlip = await soundsPlayed();
  await openCard(page, 2);
  await expect.poll(soundsPlayed).toBeGreaterThan(afterFlip);

  const beforeFinale = await soundsPlayed();
  await openCard(page, 3);
  await expect(page.getByText('BLACKJACK! 21')).toBeVisible();
  // Финал звучит сверх щелчка последней Карты: звон фишек.
  await expect.poll(soundsPlayed).toBeGreaterThan(beforeFinale + 1);
});

test('Приглашение не загружает аудиофайлы', async ({ page }) => {
  const audioRequests = [];
  page.on('request', (req) => {
    if (req.resourceType() === 'media' || /\.(mp3|wav|ogg|m4a|aac|flac|webm)(\?|$)/i.test(req.url())) audioRequests.push(req.url());
  });
  await page.goto('/');
  await soundToggle(page).click();
  for (const n of [1, 2, 3]) await openCard(page, n);
  await expect(page.getByText('BLACKJACK! 21')).toBeVisible();

  expect(audioRequests).toEqual([]);
});
