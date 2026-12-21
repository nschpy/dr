// @ts-check
import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('До игры весь текст Карт доступен скринридеру', async ({ page }) => {
  await expect(page.getByRole('list')).toMatchAriaSnapshot(`
    - listitem:
      - button "Открыть карту 1"
      - heading "Когда"
      - paragraph: 03.01.2027
      - paragraph: "13:15"
    - listitem:
      - button "Открыть карту 2"
      - heading "Где"
      - paragraph: Адрес уточняется
      - link "Маршрут"
    - listitem:
      - button "Открыть карту 3"
      - heading "Дресс-код"
      - paragraph: Black & Red
      - paragraph: /ничего розового/
  `);
});

test('С клавиатуры по закрытым Картам ходят только по рубашкам', async ({ page }) => {
  await page.getByRole('button', { name: 'Открыть карту 1' }).focus();
  const focusOrder = [await page.evaluate(() => document.activeElement?.textContent?.trim())];
  for (let i = 0; i < 3; i++) {
    await page.keyboard.press('Tab');
    focusOrder.push(await page.evaluate(() => document.activeElement?.textContent?.trim()));
  }
  expect(focusOrder).toEqual(['Открыть карту 1', 'Открыть карту 2', 'Открыть карту 3', 'Показать всё сразу']);
});
