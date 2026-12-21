// @ts-check

/** Что лежит под каждой Картой — по этим словам Гость и скринридер отличают рубашки. */
export const CARDS = ['когда', 'где', 'дресс-код'];

/** Рубашка Карты, под которой лежит `what` («когда», «где» или «дресс-код»). */
export const cardBack = (page, what) => page.getByRole('button', { name: `Открыть карту: ${what}` });

/** Все рубашки, ещё лежащие на столе. */
export const cardBacks = (page) => page.getByRole('button', { name: /^Открыть карту/ });

/** Открывает Карту: тап на телефоне, клик на десктопе — как это сделал бы Гость. */
export async function openCard(page, what, { tap = false } = {}) {
  const back = cardBack(page, what);
  if (tap) await back.tap();
  else await back.click();
}

/** Открывает Карты по очереди в порядке `cards`; по умолчанию — все три. */
export async function openCards(page, { cards = CARDS, tap = false } = {}) {
  for (const what of cards) await openCard(page, what, { tap });
}
