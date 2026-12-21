// @ts-check
import { test, expect } from '@playwright/test';
import { cardBack, cardBacks, openCard, openCards } from './helpers.js';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('Гость видит вывеску, призыв и три Карты рубашкой вверх', async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'BIRTHDAY PARTY' })).toBeVisible();
  await expect(page.getByText('Ставки сделаны. Открой три карты')).toBeVisible();

  await expect(cardBacks(page)).toHaveCount(3);
  await expectFaceDown(page, '03.01.2027', 'когда');
  await expectFaceDown(page, 'Баланс между элегантностью', 'дресс-код');
});

/**
 * Оборот закрытой Карты Гость не видит: в месте текста глаз видит рубашку.
 * (Сам текст остаётся в дереве доступности — его читает скринридер.)
 */
async function expectFaceDown(page, text, what) {
  // Вывеска занимает первый экран: Гость докручивает до Карты, прежде чем на неё смотреть.
  await cardBack(page, what).scrollIntoViewIfNeeded();
  const back = await cardBack(page, what).elementHandle();
  await expect.poll(() => page.getByText(text).evaluate((el, back) => {
    const box = el.getBoundingClientRect();
    const seen = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
    return back.contains(seen);
  }, back)).toBe(true);
}

test('Тап по первой Карте открывает дату и время Праздника', async ({ page, hasTouch }) => {
  await openCard(page, 'когда', { tap: hasTouch });

  await expect(page.getByText('03.01.2027')).toBeVisible();
  await expect(page.getByText('13:15')).toBeVisible();
  await expect(cardBack(page, 'когда')).toBeHidden();
});

test('Вторая Карта открывает адрес Праздника', async ({ page, hasTouch }) => {
  await openCard(page, 'где', { tap: hasTouch });

  await expect(page.getByRole('heading', { name: 'Где' })).toBeVisible();
  await expect(page.getByText('ул. Правды 2')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Маршрут' })).toHaveCount(0);
});

test('Третья Карта открывает Дресс-код', async ({ page, hasTouch }) => {
  await openCard(page, 'дресс-код', { tap: hasTouch });

  await expect(page.getByRole('heading', { name: 'Дресс-код' })).toBeVisible();
  await expect(page.getByText('Баланс между элегантностью')).toBeVisible();
});

test('Карты открываются с клавиатуры: Enter и Space', async ({ page }) => {
  await cardBack(page, 'где').focus();
  await page.keyboard.press('Enter');
  await expect(page.getByText('ул. Правды 2')).toBeVisible();

  await cardBack(page, 'дресс-код').focus();
  await page.keyboard.press('Space');
  await expect(page.getByText('Баланс между элегантностью')).toBeVisible();
});

test('Карты открываются в любом порядке, открытые остаются открытыми', async ({ page, hasTouch }) => {
  await openCards(page, { cards: ['дресс-код', 'когда', 'где'], tap: hasTouch });

  await expect(page.getByText('Баланс между элегантностью')).toBeVisible();
  await expect(page.getByText('03.01.2027')).toBeVisible();
  await expect(page.getByText('ул. Правды 2')).toBeVisible();
  await expect(cardBacks(page)).toHaveCount(0);
});

test.describe('Вёрстка под телефон', () => {
  test.use({ viewport: { width: 360, height: 740 } });

  test('На ширине 360px нет горизонтальной прокрутки — ни до, ни после открытия Карт', async ({ page }) => {
    // Сравниваем с 360, а не с innerWidth: мобильный браузер при переполнении отдаляет страницу и расширяет окно.
    const noHorizontalScroll = () => page.evaluate(() => document.documentElement.scrollWidth <= 360);

    expect(await noHorizontalScroll()).toBe(true);
    await openCards(page);
    await expect(page.getByText('Баланс между элегантностью')).toBeVisible();
    expect(await noHorizontalScroll()).toBe(true);
  });
});

/**
 * Анимации, которые сейчас играют на вывеске «BIRTHDAY PARTY» (мерцание неона).
 * Осознанное исключение из правила «не проверять детали анимации»: мерцание и его
 * отключение при reduced motion — критерии приёмки, а увидеть движение иначе, чем
 * через getAnimations, тест не может.
 */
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

    await openCard(page, 'когда');
    // Осознанное исключение (см. signAnimations): «без долгой анимации» — критерий
    // приёмки, проверить его можно только через getAnimations.
    const card = page.getByRole('listitem').filter({ hasText: '7♥' });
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
  await openCards(page, { tap: hasTouch });

  for (const rank of ['7♥', '7♠', '7♦']) await expect(page.getByText(rank, { exact: true })).toBeVisible();
});

test('Карта Дресс-кода описывает образ: элегантность, гламур и комфорт', async ({ page, hasTouch }) => {
  await openCard(page, 'дресс-код', { tap: hasTouch });

  await expect(page.getByText('Баланс между элегантностью, гламуром и комфортом (чёрный, красный, золото, бархат или пайетки)')).toBeVisible();
});

test('Приглашение не загружает картинок — вся графика нарисована CSS/SVG', async ({ page, hasTouch }) => {
  const images = [];
  page.on('request', (request) => {
    if (request.resourceType() === 'image') images.push(request.url());
  });
  await page.reload();
  await openCards(page, { tap: hasTouch });
  await expect(page.getByText('Баланс между элегантностью')).toBeVisible();

  expect(images).toEqual([]);
});
