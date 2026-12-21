// @ts-check
import { test, expect } from '@playwright/test';
import { cardBack, openCards } from './helpers.js';

/** Начало Праздника — независимый от страницы источник истины из спеки. */
const START = new Date('2027-01-03T13:15:00+03:00');

const jackpot = (page) => page.getByText('Джекпот! Жду тебя за главным столом');

test('Финал «Джекпот!» появляется только после третьей Карты', async ({ page }) => {
  await page.goto('/');
  await expect(jackpot(page)).toBeHidden();

  await openCards(page, { cards: ['где', 'дресс-код'] });
  await expect(jackpot(page)).toBeHidden();

  await openCards(page, { cards: ['когда'] });
  await expect(jackpot(page)).toBeVisible();
});

test('Двойной клик по третьей Карте показывает один финал', async ({ page }) => {
  await page.goto('/');
  await openCards(page, { cards: ['когда', 'где'] });

  await cardBack(page, 'дресс-код').dblclick();

  await expect(jackpot(page)).toBeVisible();
  await expect(jackpot(page)).toHaveCount(1);
});

const countdown = (page) => page.getByRole('timer');

/** Останавливает часы страницы на заданном моменте; дальше они идут только по runFor. */
async function freezeClockAt(page, time) {
  await page.clock.install({ time: new Date(time.getTime() - 60_000) });
  await page.clock.pauseAt(time);
}

/** Момент «за 2 дня 3 часа 4 минуты 5 секунд до начала». */
const BEFORE_START = new Date(START.getTime() - (((2 * 24 + 3) * 60 + 4) * 60 + 5) * 1000);

test('Отсчёт в финале показывает верный остаток до начала Праздника', async ({ page }) => {
  await freezeClockAt(page, BEFORE_START);
  await page.goto('/');
  await openCards(page);

  await expect(countdown(page)).toHaveText('До начала: 2 дн 03 ч 04 мин 05 с');

  await page.clock.runFor(1000);
  await expect(countdown(page)).toHaveText('До начала: 2 дн 03 ч 04 мин 04 с');
});

test.describe('Гость в другом часовом поясе', () => {
  test.use({ timezoneId: 'America/Los_Angeles' });

  test('видит тот же остаток до начала Праздника', async ({ page }) => {
    await freezeClockAt(page, BEFORE_START);
    await page.goto('/');
    await openCards(page);

    await expect(countdown(page)).toHaveText('До начала: 2 дн 03 ч 04 мин 05 с');
  });
});

test('После начала Праздника вместо отсчёта — «праздник уже идёт»', async ({ page }) => {
  await freezeClockAt(page, new Date(START.getTime() + 90 * 60 * 1000));
  await page.goto('/');
  await openCards(page);

  await expect(countdown(page)).toHaveText('Праздник уже идёт');
  await expect(page.getByText(/-\d/)).toHaveCount(0);
});

test('Отсчёт сам сменяется на «праздник уже идёт» в момент начала', async ({ page }) => {
  await freezeClockAt(page, new Date(START.getTime() - 2000));
  await page.goto('/');
  await openCards(page);
  await expect(countdown(page)).toHaveText('До начала: 0 дн 00 ч 00 мин 02 с');

  await page.clock.runFor(2000);
  await expect(countdown(page)).toHaveText('Праздник уже идёт');
});

const chipRain = (page) => page.getByRole('img', { name: 'Дождь из фишек' });

test('В финале идёт дождь из фишек', async ({ page }) => {
  await page.goto('/');
  await expect(chipRain(page)).toBeHidden();

  await openCards(page);
  await expect(chipRain(page)).toBeVisible();
});

test.describe('Гость предпочитает меньше движения', () => {
  test.use({ reducedMotion: 'reduce' });

  test('видит финал без дождя из фишек', async ({ page }) => {
    await page.goto('/');
    await openCards(page);

    await expect(jackpot(page)).toBeVisible();
    await expect(chipRain(page)).toBeHidden();
  });
});
