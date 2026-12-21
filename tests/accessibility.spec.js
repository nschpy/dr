// @ts-check
import { test, expect } from '@playwright/test';
import { cardBack } from './helpers.js';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('До игры весь текст Карт доступен скринридеру', async ({ page }) => {
  await expect(page.getByRole('list')).toMatchAriaSnapshot(`
    - listitem:
      - 'button "Открыть карту: когда"'
      - heading "Когда"
      - paragraph: 03.01.2027
      - paragraph: "13:15"
    - listitem:
      - 'button "Открыть карту: где"'
      - heading "Где"
      - paragraph: Адрес уточняется
      - link "Маршрут"
    - listitem:
      - 'button "Открыть карту: дресс-код"'
      - heading "Дресс-код"
      - paragraph: Black & Red
      - paragraph: /ничего розового/
  `);
});

test('С клавиатуры по закрытым Картам ходят только по рубашкам', async ({ page }) => {
  await cardBack(page, 'когда').focus();
  const focusOrder = [await page.evaluate(() => document.activeElement?.textContent?.trim())];
  for (let i = 0; i < 3; i++) {
    await page.keyboard.press('Tab');
    focusOrder.push(await page.evaluate(() => document.activeElement?.textContent?.trim()));
  }
  expect(focusOrder).toEqual(['Открыть карту: когда', 'Открыть карту: где', 'Открыть карту: дресс-код', 'Показать всё сразу']);
});
