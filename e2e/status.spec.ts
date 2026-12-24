/* eslint-disable camelcase -- Fixtures match the public Directus field names. */
import { AxeBuilder } from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const examQuestion = 'Дали е испитна?';
const midtermQuestion = 'Дали е колоквиумска?';
const endpoint = 'https://data.finki-hub.com/items/academic_calendar**';
const json = {
  data: [
    {
      cycle: 'first',
      ends: '2027-01-16',
      imported_at: '2027-01-16T05:30:00Z',
      name: 'Колоквиумска недела',
      starts: '2027-01-09',
    },
    {
      cycle: 'first',
      ends: '2027-04-10',
      imported_at: '2027-01-16T05:30:00Z',
      name: 'Колоквиумска недела',
      starts: '2027-04-03',
    },
    {
      cycle: 'first',
      ends: '2027-01-12',
      imported_at: '2027-01-17T05:30:00Z',
      name: 'Настава',
      starts: '2026-11-23',
    },
    {
      cycle: 'first',
      ends: '2027-02-12',
      imported_at: '2027-01-17T05:30:00Z',
      name: 'Прва испитна сесија',
      starts: '2027-01-18',
    },
  ],
};

test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: '2027-01-17T22:59:30Z' });
});

test('changes at midnight in Skopje without reloading', async ({ page }) => {
  await page.route(endpoint, (route) => route.fulfill({ json }));
  await page.goto('/');
  await expect(page.getByText('НЕ', { exact: true })).toBeVisible();
  const main = page.getByRole('main');
  await expect(main).toContainText('Следната испитна сесија започнува утре.');
  await expect(main).toContainText('18 јануари – 12 февруари 2027');
  await expect(main.getByRole('link')).toHaveCount(0);
  await page.clock.fastForward(31_000);
  await expect(page.getByText('ДА', { exact: true })).toBeVisible();
  await expect(main).toContainText('Испитната сесија завршува за 25 дена.');
  await expect(main.getByRole('link')).toHaveCount(0);
});

test('refreshes the calendar on return without polling in the meantime', async ({
  page,
}) => {
  let requests = 0;
  await page.route(endpoint, (route) => {
    requests += 1;
    const data = json.data.map((event) =>
      requests > 1 && event.name === 'Прва испитна сесија'
        ? { ...event, starts: '2027-01-19' }
        : event,
    );
    return route.fulfill({ json: { data } });
  });
  const setVisibility = (state: DocumentVisibilityState) =>
    page.evaluate((value) => {
      Object.defineProperty(document, 'visibilityState', {
        configurable: true,
        value,
      });
      document.dispatchEvent(new Event('visibilitychange'));
    }, state);

  await page.goto('/');
  await expect(page.getByText('утре')).toBeVisible();
  await page.clock.fastForward(3_600_000);
  await expect(page.getByText('ДА', { exact: true })).toBeVisible();
  await setVisibility('hidden');
  await page.clock.fastForward(3_600_000);
  expect(requests).toBe(1);

  await setVisibility('visible');
  await expect(page.getByText('НЕ', { exact: true })).toBeVisible();
  await expect(page.getByRole('main')).toContainText('19 јануари');
  expect(requests).toBe(2);
});

test('offers retry on failure and reuses a recent calendar on reload', async ({
  page,
}) => {
  let online = false;
  await page.route(endpoint, (route) =>
    online ? route.fulfill({ json }) : route.abort(),
  );
  await page.goto('/');
  await expect(
    page.getByText('Нема достапни податоци за денес.'),
  ).toBeVisible();
  const fallback = page.getByRole('link', { name: 'Академски календар' });
  await expect(fallback).toHaveAttribute(
    'href',
    'https://finki.ukim.mk/studii-2/akademski-resursi-i-raspored/akademski-kalendar/',
  );
  online = true;
  await page.getByRole('button', { name: 'Обиди се повторно' }).click();
  await expect(page.getByText('утре')).toBeVisible();
  await expect(fallback).toHaveCount(0);
  online = false;
  await page.reload();
  await expect(page.getByText('утре')).toBeVisible();
});

test('says when the next dates are not published yet', async ({ page }) => {
  const data = json.data.filter(
    (event) => event.name !== 'Колоквиумска недела',
  );
  let online = true;
  await page.route(endpoint, (route) =>
    online ? route.fulfill({ json: { data } }) : route.abort(),
  );
  await page.goto('/?mode=midterms');
  const main = page.getByRole('main');
  const unpublished = main.getByText('Следните датуми сѐ уште не се објавени.');
  const retry = main.getByRole('button', { name: 'Обиди се повторно' });
  await expect(unpublished).toBeVisible();
  await expect(
    main.getByRole('link', { name: 'Академски календар' }),
  ).toBeVisible();
  await expect(retry).toHaveCount(0);

  // The cached calendar cannot tell whether new dates are out.
  online = false;
  await page.reload();
  await expect(
    main.getByText('Нема достапни податоци за денес.'),
  ).toBeVisible();
  await expect(unpublished).toHaveCount(0);
  online = true;
  await retry.click();
  await expect(unpublished).toBeVisible();
});

test('fits the screen and passes accessibility checks in both themes', async ({
  page,
}) => {
  await page.route(endpoint, (route) => route.fulfill({ json }));
  await page.goto('/');
  await expect(page.getByText('утре')).toBeVisible();
  for (const theme of ['light', 'dark']) {
    if (theme === 'dark')
      await page.getByRole('button', { name: 'Префрли на темна тема' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-kb-theme', theme);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    // Measure the settled theme after the header controls finish changing color.
    await page.evaluate(async () => {
      await Promise.all(document.getAnimations().map((item) => item.finished));
    });
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(results.violations, theme).toEqual([]);
  }
});

test('switches the entire page and remembers the language', async ({
  page,
}) => {
  await page.route(endpoint, (route) => route.fulfill({ json }));
  await page.goto('/');
  const picker = page.getByRole('banner').getByRole('combobox');
  const payments = page
    .getByRole('navigation')
    .locator('a[href="https://payments.finki-hub.com"]');
  await expect(payments).toHaveAccessibleName('Уплатници');
  await expect(page.getByRole('navigation').getByRole('link')).toHaveCount(7);
  await expect(picker).toHaveText('MK');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'ФИНКИ Хаб / Дали е испитна?',
  );
  for (const [
    code,
    question,
    midterm,
    negative,
    tomorrow,
    month,
    platforms,
    paymentLabel,
  ] of [
    [
      'sq',
      'A është afati i provimeve?',
      'A është java e kolokuiumeve?',
      'JO',
      'nesër',
      'janar',
      'Platforma të tjera',
      'Pagesat',
    ],
    [
      'tr',
      'Sınav dönemi mi?',
      'Vize haftası mı?',
      'HAYIR',
      'yarın',
      'Ocak',
      'Diğer platformlar',
      'Ödemeler',
    ],
    [
      'en',
      'Is it exam season?',
      'Is it midterm week?',
      'NO',
      'tomorrow',
      'January',
      'Other platforms',
      'Payments',
    ],
  ] as const) {
    await picker.click();
    await page
      .getByRole('option')
      .filter({ hasText: code.toUpperCase() })
      .click();
    await expect(page.locator('html')).toHaveAttribute('lang', code);
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      question,
    );
    await expect(page.getByRole('heading', { level: 2 })).toHaveAccessibleName(
      question,
    );
    await expect(page.getByText(negative, { exact: true })).toBeVisible();
    await expect(page.getByRole('main')).toContainText(tomorrow);
    await expect(page.getByRole('main')).toContainText(month);
    const word = page.getByRole('heading', { level: 2 }).getByRole('button');
    await word.click();
    await expect(page.getByRole('heading', { level: 2 })).toHaveAccessibleName(
      midterm,
    );
    await expect(page.getByText(negative, { exact: true })).toBeVisible();
    await word.click();
    await expect(page.getByRole('heading', { level: 2 })).toHaveAccessibleName(
      question,
    );
    await expect(
      page.getByRole('navigation', { name: platforms }),
    ).toBeVisible();
    await expect(payments).toHaveAccessibleName(paymentLabel);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  await page.reload();
  await expect(picker).toHaveText('EN');
  await expect(page.getByText('NO', { exact: true })).toBeVisible();
  await picker.click();
  await page.getByRole('option', { name: 'Македонски' }).click();
  await expect(page.getByText('НЕ', { exact: true })).toBeVisible();
});

test('keeps the Payments header dimensions and skip link', async ({
  isMobile,
  page,
}) => {
  await page.route(endpoint, (route) => route.fulfill({ json }));
  await page.goto('/');
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
  const header = page.getByRole('banner');
  const controls = header.getByRole('combobox');
  const widths = isMobile ? [430] : [1_024, 1_440, 1_920];
  for (const width of widths) {
    await page.setViewportSize({ height: 900, width });
    await expect(header).toHaveCSS('height', '65px');
    await expect(header.getByRole('img')).toHaveCSS(
      'width',
      isMobile ? '40px' : '44px',
    );
    await expect(header.getByRole('heading')).toHaveCSS(
      'font-size',
      isMobile ? '15px' : '18px',
    );
    await expect(
      header.getByRole('link', { name: 'ФИНКИ Хаб на GitHub' }),
    ).toHaveCSS('height', '36px');
    await expect(controls).toHaveCSS('height', '40px');
    await expect(controls).toHaveCSS('font-size', '14px');
    await expect(controls.locator('svg').first()).toHaveCSS('width', '16px');
    await expect(header.getByRole('button')).toHaveCSS('height', '36px');
  }
  await page.keyboard.press('Tab');
  await expect(
    page.getByRole('link', { name: 'Прескокни до содржината' }),
  ).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/#main');
});

test('changes the default question when midterm week ends at midnight', async ({
  page,
}) => {
  await page.clock.setFixedTime('2027-01-16T22:59:59Z');
  await page.route(endpoint, (route) => route.fulfill({ json }));
  await page.goto('/');
  const main = page.getByRole('main');
  await expect(main.getByRole('heading')).toHaveAccessibleName(midtermQuestion);
  await expect(main.getByText('ДА', { exact: true })).toBeVisible();
  await expect(main).toContainText('Колоквиумската недела завршува денес.');
  await page.clock.setFixedTime('2027-01-16T23:00:01Z');
  await page.clock.fastForward(61_000);
  await expect(main.getByRole('heading')).toHaveAccessibleName(examQuestion);
  await expect(main).toContainText('Следната испитна сесија започнува утре.');
});

test('switches modes using the handwritten note, keyboard and browser history', async ({
  page,
}) => {
  await page.route(endpoint, (route) => route.fulfill({ json }));
  await page.goto('/');
  const main = page.getByRole('main');
  const question = main.getByRole('heading');
  const word = question.getByRole('button');
  await expect(question).toHaveAccessibleName(examQuestion);
  await word.getByText('А колоквиумска?').click();
  await expect(question).toHaveAccessibleName(midtermQuestion);
  await expect(main).toContainText('3 април – 10 април 2027');
  await expect(page).toHaveURL('/?mode=midterms');
  await page.reload();
  await expect(question).toHaveAccessibleName(midtermQuestion);
  await word.press('Space');
  await expect(question).toHaveAccessibleName(examQuestion);
  await word.getByText('А колоквиумска?').click();
  await expect(question).toHaveAccessibleName(midtermQuestion);
  await word.press('Enter');
  await expect(question).toHaveAccessibleName(examQuestion);
  await page.goBack();
  await expect(question).toHaveAccessibleName(midtermQuestion);
  await page.goForward();
  await expect(question).toHaveAccessibleName(examQuestion);
  await expect(word).toHaveAccessibleName('испитна А колоквиумска?');
});

test('centers the question and answer with the dates below the countdown', async ({
  page,
}) => {
  await page.route(endpoint, (route) => route.fulfill({ json }));
  await page.goto('/');
  const main = page.getByRole('main');
  const question = main.getByRole('heading');
  const answer = main.getByText('НЕ', { exact: true });
  await expect(answer).toBeVisible();
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
  for (const name of [examQuestion, midtermQuestion]) {
    await expect(question).toHaveAccessibleName(name);
    const layout = await main.evaluate((element) => {
      const bounds = element.getBoundingClientRect();
      const heading = element.querySelector('h2')?.getBoundingClientRect();
      const [result, countdown, dates] = Array.from(
        element.querySelectorAll('p'),
        (item) => item.getBoundingClientRect(),
      );
      if (!heading || !result || !countdown || !dates)
        throw new Error('Expected a question, answer, countdown and dates');
      return {
        bottomGap: bounds.bottom - dates.bottom,
        center: (heading.top + result.bottom) / 2,
        stacked: dates.top >= countdown.bottom,
        target: (bounds.top + bounds.bottom) / 2,
      };
    });
    expect(Math.abs(layout.center - layout.target)).toBeLessThan(1);
    expect(layout.stacked).toBe(true);
    expect(layout.bottomGap).toBeLessThan(32);
    await question.getByRole('button').click();
  }
});

test('honors shared midterm links and keeps the controls usable on narrow screens', async ({
  page,
}) => {
  await page.route(endpoint, (route) => route.fulfill({ json }));
  await page.setViewportSize({ height: 640, width: 320 });
  await page.goto('/?mode=midterms');
  const main = page.getByRole('main');
  await expect(main).toContainText('Следната колоквиумска недела започнува');
  const question = main.getByRole('heading');
  await expect(question).toHaveAccessibleName(midtermQuestion);
  for (const next of [examQuestion, midtermQuestion]) {
    await question.getByRole('button').click();
    await expect(question).toHaveAccessibleName(next);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
});
