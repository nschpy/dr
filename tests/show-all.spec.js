// @ts-check
import { test, expect } from '@playwright/test';

const showAll = (page) => page.getByRole('button', { name: 'Показать всё сразу' });

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('«Показать всё сразу» одним действием открывает все Карты и финал', async ({ page }) => {
  await showAll(page).click();

  await expect(page.getByText('03.01.2027')).toBeVisible();
  await expect(page.getByText('13:15')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Маршрут' })).toBeVisible();
  await expect(page.getByText('Black & Red')).toBeVisible();
  await expect(page.getByRole('button', { name: /^Открыть карту/ })).toHaveCount(0);

  await expect(page.getByText('BLACKJACK! 21')).toBeVisible();
  await expect(page.getByRole('timer')).toHaveText(/^До начала: |^Праздник уже идёт$/);
  await expect(page.getByRole('button', { name: 'Добавить в календарь' })).toBeVisible();
});

test('После «Показать всё сразу» финал без анимации: дождя из фишек нет', async ({ page }) => {
  await showAll(page).click();

  await expect(page.getByText('BLACKJACK! 21')).toBeVisible();
  await expect(page.getByRole('img', { name: 'Дождь из фишек' })).toBeHidden();
});

test('«Показать всё сразу» работает и после части открытых Карт', async ({ page }) => {
  await page.getByRole('button', { name: 'Открыть карту 2' }).click();
  await showAll(page).click();

  await expect(page.getByText('03.01.2027')).toBeVisible();
  await expect(page.getByText('Black & Red')).toBeVisible();
  await expect(page.getByText('BLACKJACK! 21')).toBeVisible();
});

test('«Показать всё сразу» доступна с клавиатуры', async ({ page }) => {
  await showAll(page).focus();
  await page.keyboard.press('Enter');

  await expect(page.getByText('BLACKJACK! 21')).toBeVisible();
});
