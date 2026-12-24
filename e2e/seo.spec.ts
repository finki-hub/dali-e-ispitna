import { expect, test } from '@playwright/test';

const origin = 'https://dalieispitna.finki-hub.com';
const website =
  /<script type="application\/ld\+json">(?<json>[^<]+)<\/script>/u;

test('shares one canonical page and a static preview before JavaScript runs', async ({
  request,
}) => {
  for (const path of ['/', '/?mode=exams', '/?mode=midterms']) {
    const response = await request.get(path);
    const html = await response.text();
    expect(response.ok()).toBe(true);
    expect(html).toContain(`<link rel="canonical" href="${origin}"`);
    expect(html).toContain(`property="og:url" content="${origin}"`);
    expect(html).toContain(
      `property="og:image" content="${origin}/og-image.png"`,
    );
    expect(html).toContain(
      `name="twitter:image" content="${origin}/og-image.png"`,
    );
    expect(html).toContain('name="twitter:card" content="summary_large_image"');
    expect(html).toContain(
      'property="og:title" content="ФИНКИ Хаб / Дали е испитна?"',
    );
    expect(html).not.toContain('name="robots" content="noindex"');
    const schema = website.exec(html)?.groups?.['json'];
    expect(JSON.parse(schema ?? 'null')).toMatchObject({
      '@type': 'WebSite',
      publisher: { '@id': 'https://finki-hub.com/#organization' },
      url: `${origin}/`,
    });
  }
  const card = await request.get('/og-image.png');
  expect(card.headers()['content-type']).toContain('image/png');
  const png = await card.body();
  expect(png.readUInt32BE(16)).toBe(1_200);
  expect(png.readUInt32BE(20)).toBe(630);
});

test('publishes a single canonical URL in the sitemap', async ({ request }) => {
  const robots = await request.get('/robots.txt');
  expect(await robots.text()).toContain(`Sitemap: ${origin}/sitemap.xml`);
  const sitemap = await request.get('/sitemap.xml');
  const xml = await sitemap.text();
  expect(xml).toContain(`<loc>${origin}/</loc>`);
  expect(xml.split('<loc>')).toHaveLength(2);
});
