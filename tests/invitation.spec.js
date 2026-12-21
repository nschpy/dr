// @ts-check
import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('Гость видит вывеску, подзаголовок, призыв и три Карты рубашкой вверх', async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'BIRTHDAY PARTY' })).toBeVisible();
  await expect(page.getByText('приглашает на свой день рождения')).toBeVisible();
  await expect(page.getByText('Ставки сделаны. Открой три карты')).toBeVisible();

  await expect(page.getByRole('button', { name: /^Открыть карту/ })).toHaveCount(3);
  await expectFaceDown(page, '03.01.2027', 1);
  await expectFaceDown(page, 'Black & Red', 3);
});

/**
 * Оборот закрытой Карты Гость не видит: в месте текста глаз видит рубашку.
 * (Сам текст остаётся в дереве доступности — его читает скринридер.)
 */
async function expectFaceDown(page, text, n) {
  const back = await page.getByRole('button', { name: `Открыть карту ${n}` }).elementHandle();
  await expect.poll(() => page.getByText(text).evaluate((el, back) => {
    const box = el.getBoundingClientRect();
    const seen = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
    return back.contains(seen);
  }, back)).toBe(true);
}

/** Тап на телефоне, клик на десктопе — как это сделал бы Гость. */
async function openCard(page, n, hasTouch) {
  const back = page.getByRole('button', { name: `Открыть карту ${n}` });
  if (hasTouch) await back.tap();
  else await back.click();
}

test('Тап по первой Карте открывает дату и время Праздника', async ({ page, hasTouch }) => {
  await openCard(page, 1, hasTouch);

  await expect(page.getByText('03.01.2027')).toBeVisible();
  await expect(page.getByText('13:15')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Открыть карту 1' })).toBeHidden();
});

test('Вторая Карта открывает место Праздника с «Маршрутом» на Яндекс Карты', async ({ page, hasTouch }) => {
  await openCard(page, 2, hasTouch);

  await expect(page.getByRole('heading', { name: 'Где' })).toBeVisible();
  const route = page.getByRole('link', { name: 'Маршрут' });
  await expect(route).toBeVisible();
  await expect(route).toHaveAttribute('href', /^https:\/\/yandex\.ru\/maps\//);
});

test('Третья Карта открывает Дресс-код Black & Red', async ({ page, hasTouch }) => {
  await openCard(page, 3, hasTouch);

  await expect(page.getByRole('heading', { name: 'Дресс-код' })).toBeVisible();
  await expect(page.getByText('Black & Red')).toBeVisible();
});

test('Карты открываются с клавиатуры: Enter и Space', async ({ page }) => {
  await page.getByRole('button', { name: 'Открыть карту 2' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('link', { name: 'Маршрут' })).toBeVisible();

  await page.getByRole('button', { name: 'Открыть карту 3' }).focus();
  await page.keyboard.press('Space');
  await expect(page.getByText('Black & Red')).toBeVisible();
});

test('Карты открываются в любом порядке, открытые остаются открытыми', async ({ page, hasTouch }) => {
  for (const n of [3, 1, 2]) await openCard(page, n, hasTouch);

  await expect(page.getByText('Black & Red')).toBeVisible();
  await expect(page.getByText('03.01.2027')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Маршрут' })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Открыть карту/ })).toHaveCount(0);
});

test.describe('Вёрстка под телефон', () => {
  test.use({ viewport: { width: 360, height: 740 } });

  test('На ширине 360px нет горизонтальной прокрутки — ни до, ни после открытия Карт', async ({ page }) => {
    // Сравниваем с 360, а не с innerWidth: мобильный браузер при переполнении отдаляет страницу и расширяет окно.
    const noHorizontalScroll = () => page.evaluate(() => document.documentElement.scrollWidth <= 360);

    expect(await noHorizontalScroll()).toBe(true);
    for (const n of [1, 2, 3]) await page.getByRole('button', { name: `Открыть карту ${n}` }).click();
    await expect(page.getByText('Black & Red')).toBeVisible();
    expect(await noHorizontalScroll()).toBe(true);
  });
});

/** Анимации, которые сейчас играют на вывеске «BIRTHDAY PARTY» (мерцание неона). */
const signAnimations = (page) =>
  page.getByRole('heading', { name: 'BIRTHDAY PARTY' }).evaluate((sign) =>
    sign.getAnimations({ subtree: true }).filter((a) => a.playState === 'running').length);

test('Вывеска «BIRTHDAY PARTY» мерцает как неон', async ({ page }) => {
  expect(await signAnimations(page)).toBeGreaterThan(0);
});

test.describe('Гость просит меньше движения', () => {
  test.use({ reducedMotion: 'reduce' });

  test('Вывеска не мерцает, Карта открывается без долгой анимации', async ({ page }) => {
    expect(await signAnimations(page)).toBe(0);

    await page.getByRole('button', { name: 'Открыть карту 1' }).click();
    const card = page.locator('li').filter({ hasText: '7♥' });
    const longAnimations = await card.evaluate((el) =>
      el.getAnimations({ subtree: true }).filter((a) => {
        const { duration, delay } = a.effect.getComputedTiming();
        return duration + delay > 200;
      }).length);
    expect(longAnimations).toBe(0);
    await expect(page.getByText('03.01.2027')).toBeVisible();
  });
});

test('Под рубашками три семёрки: 7♥, 7♠, 7♦', async ({ page, hasTouch }) => {
  for (const n of [1, 2, 3]) await openCard(page, n, hasTouch);

  for (const rank of ['7♥', '7♠', '7♦']) await expect(page.getByText(rank, { exact: true })).toBeVisible();
});

test('Карта Дресс-кода прямо говорит: ничего розового', async ({ page, hasTouch }) => {
  await openCard(page, 3, hasTouch);

  await expect(page.getByText('Чёрное и красное — и ничего розового, неон оставь нам')).toBeVisible();
});

test('Приглашение не загружает картинок — вся графика нарисована CSS/SVG', async ({ page, hasTouch }) => {
  const images = [];
  page.on('request', (request) => {
    if (request.resourceType() === 'image') images.push(request.url());
  });
  await page.reload();
  for (const n of [1, 2, 3]) await openCard(page, n, hasTouch);
  await expect(page.getByText('Black & Red')).toBeVisible();

  expect(images).toEqual([]);
});
