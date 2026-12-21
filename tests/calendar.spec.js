// @ts-check
import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { openCards } from './helpers.js';

const addToCalendar = (page) => page.getByRole('button', { name: 'Добавить в календарь' });

/** Разворачивает перенесённые строки iCalendar (RFC 5545, 3.1). */
const unfold = (ics) => ics.replace(/\r\n[ \t]/g, '');

test('Кнопка «Добавить в календарь» появляется в финале', async ({ page }) => {
  await page.goto('/');
  await expect(addToCalendar(page)).toBeHidden();

  await openCards(page);
  await expect(addToCalendar(page)).toBeVisible();
});

test('«Добавить в календарь» скачивает .ics с событием Праздника', async ({ page }) => {
  await page.goto('/');
  await openCards(page);

  const [download] = await Promise.all([page.waitForEvent('download'), addToCalendar(page).click()]);
  expect(download.suggestedFilename()).toMatch(/\.ics$/);

  const ics = unfold(await readFile(await download.path(), 'utf8'));
  expect(ics).toMatch(/^BEGIN:VCALENDAR\r\n/);
  expect(ics).toContain('BEGIN:VEVENT\r\n');
  expect(ics).toContain('\r\nDTSTART:20270103T101500Z\r\n');
  expect(ics).toContain('\r\nDTEND:20270103T141500Z\r\n');
  expect(ics).toMatch(/\r\nSUMMARY:[^\r\n]*Вик[^\r\n]*\r\n/);
  expect(ics).toContain('\r\nLOCATION:ул. Правды 2\r\n');
  expect(ics).toMatch(/\r\nDESCRIPTION:[^\r\n]*Дресс-код: Баланс между элегантностью/);
  expect(ics).toMatch(/BEGIN:VALARM\r\n[\s\S]*TRIGGER:-P[\s\S]*END:VALARM\r\n/);
  expect(ics).toMatch(/END:VCALENDAR\r\n$/);
});
