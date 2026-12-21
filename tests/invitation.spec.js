// @ts-check
import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('Гость видит вывеску, подзаголовок, призыв и три Карты рубашкой вверх', async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'ВИКА' })).toBeVisible();
  await expect(page.getByText('приглашает на свой день рождения')).toBeVisible();
  await expect(page.getByText('Ставки сделаны. Открой три карты')).toBeVisible();

  await expect(page.getByRole('button', { name: /^Открыть карту/ })).toHaveCount(3);
  await expect(page.getByText('03.01.2027')).toBeHidden();
  await expect(page.getByText('Black & Red')).toBeHidden();
});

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
