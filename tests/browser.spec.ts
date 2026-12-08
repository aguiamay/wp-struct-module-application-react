import { expect, test } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { mkdirSync, existsSync, realpathSync } from 'node:fs';

const visual = 'validation/screenshots';
const doc = '/pf/noticias/bh-demo-campanhas';
const wide = '/pj/noticias/bh-demo-evolucoes-do-hub';

test('navega entre públicos, destaques, assuntos e páginas com a API real', async ({ page }) => {
  mkdirSync(visual, { recursive: true });
  const errors: string[] = [];
  const directApi: string[] = [];
  page.on('pageerror', error => errors.push(error.name));
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('request', request => {
    if (request.headers().authorization || request.url().includes('/wp-json/blog-hub/communications/v1')) directApi.push(new URL(request.url()).pathname);
  });
  const response = await page.goto('/');
  await expect(page).toHaveURL(/\/pf$/);
  expect(response?.headers()['cache-control']).toContain('no-store');
  await expect(page.getByRole('heading', { name:'Destaques' })).toBeVisible();
  await expect(page.getByRole('complementary', { name:'Live em andamento' })).toBeVisible();
  await expect(page.getByRole('heading', { name:'Explore por assunto' })).toBeVisible();
  await expect(page.getByRole('heading', { name:'Comunicações ao cliente' })).toBeVisible();
  await expect(page.getByRole('heading', { name:'Próximas lives' })).toBeVisible();
  await expect(page.locator('main img').first()).toBeVisible();
  await page.locator('main img').first().evaluate((image: HTMLImageElement) => image.decode());
  await page.screenshot({ path: visual + '/home-desktop.png', fullPage: true });
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name:'Ir para o conteúdo' })).toBeFocused();
  for (const width of [390,768,1440]) {
    await page.setViewportSize({ width, height: 1000 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    if (width === 390) await page.screenshot({ path: visual + '/home-mobile.png', fullPage: true });
  }
  await page.getByRole('link', { name:/Demo · Campanhas/ }).first().click();
  await expect(page).toHaveURL(new RegExp(doc + '$'));
  const password = process.env.BLOG_HUB_API_PASSWORD;
  const encoded = Buffer.from(process.env.BLOG_HUB_API_USER + ':' + password).toString('base64');
  const html = await page.content();
  expect(Boolean(password && !html.includes(password) && !html.includes(encoded))).toBe(true);
  await page.getByRole('navigation', { name:'Menu editorial' }).getByRole('link', { name:'Campanhas', exact:true }).click();
  await expect(page.getByRole('heading', { name:'Campanhas', level:1 })).toBeVisible();
  await page.screenshot({ path: visual + '/assunto.png', fullPage: true });
  await page.getByRole('link', { name:'Próxima' }).click();
  await expect(page).toHaveURL(/page=2/);
  await expect(page.getByRole('navigation', { name:'Paginação' }).getByText('2', { exact:true })).toHaveAttribute('aria-current','page');
  await page.getByLabel('Público').selectOption('pj');
  await expect(page).toHaveURL(/\/pj$/);
  await page.getByLabel('Público').selectOption('private');
  await expect(page).toHaveURL(/\/private$/);
  await expect(page.getByRole('link', { name:/Demo · Campanhas/ }).first()).toBeVisible();
  await page.getByLabel('Público').selectOption('sem-conteudo');
  await expect(page).toHaveURL(/\/sem-conteudo$/);
  await expect(page.getByText('Sem destaques para este público')).toBeVisible();
  await expect(page.getByRole('complementary', { name:'Live em andamento' })).toHaveCount(0);
  expect(errors).toEqual([]);
  expect(directApi).toEqual([]);
});

test('renderiza os dois layouts, todos os blocos e ações da notícia', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.addInitScript(() => Object.defineProperty(navigator, 'share', { value: undefined }));
  await page.goto(doc);
  await expect(page.locator('[data-layout="side-image"]')).toBeVisible();
  const editorial = page.locator('.editorial');
  for (const selector of ['p strong','h2','ol li ul, ol li ol','blockquote cite','figure img','figure figcaption','hr','table thead th','table tbody td','table tfoot','table caption']) {
    await expect(editorial.locator(selector).first()).toBeVisible();
  }
  await expect(page.getByRole('link', { name:'Abrir PDF' })).toHaveAttribute('href', /\.pdf/);
  await page.getByRole('button', { name:'Compartilhar' }).click();
  await expect(page.getByText('Link copiado.')).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(page.url());
  await page.screenshot({ path: visual + '/noticia-side-image.png', fullPage: true });
  await page.setViewportSize({ width:390, height:1000 });
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.screenshot({ path: visual + '/blocos-editoriais-mobile.png', fullPage: true });
  await page.setViewportSize({ width:1440, height:1050 });
  await page.goto(wide);
  await expect(page.locator('[data-layout="wide-image"]')).toBeVisible();
  await page.screenshot({ path: visual + '/noticia-wide-image.png', fullPage: true });
  await page.goto('/pf/noticias/bh-demo-novidades-gerais');
  await expect(page.getByRole('heading', { name:/Demo · Novidades/ })).toBeVisible();
  await expect(page.getByRole('link', { name:'Abrir PDF' })).toHaveCount(0);
  await expect(page.getByRole('button', { name:'Compartilhar' })).toHaveCount(0);
});

test('abre uma comunicação e uma live e conserva filtros e peças', async ({ page }) => {
  await page.goto('/pf/comunicacoes?status=active');
  await expect(page.getByRole('link', { name:'Vigente', exact:true })).toHaveAttribute('aria-current','page');
  await page.getByRole('link', { name:'Comunicado vigente', exact:true }).click();
  await expect(page.getByRole('heading', { name:'Peças de comunicação' })).toBeVisible();
  await expect(page.locator('.materials li')).toHaveCount(4);
  await expect(page.locator('.materials li a').first()).toHaveAttribute('href','https://example.com/email');
  await expect(page.locator('.materials li a').nth(1)).toHaveAttribute('href',/\.pdf$/);
  await page.screenshot({ path: visual + '/comunicacao.png', fullPage: true });
  await page.goto('/pf/lives?status=upcoming');
  await expect(page.getByRole('heading', { name:'Lives' })).toBeVisible();
  await expect(page.getByRole('complementary', { name:'Live em andamento' })).toBeVisible();
  await page.screenshot({ path: visual + '/lives.png', fullPage: true });
  await page.getByRole('link', { name:'Live futura', exact:true }).click();
  await expect(page.getByRole('link', { name:'Assistir à transmissão' })).toHaveAttribute('href','https://example.com/transmissao');
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('link', { name:'Adicionar ao calendário' }).click()]);
  expect(download.suggestedFilename()).toMatch(/^live-\d+\.ics$/);
});

test('trata falta de recurso e falhas da configuração e da API', async ({ page, request }) => {
  for (const path of ['/publico-inexistente', '/pf/noticias/recurso-indisponivel', '/pf/assuntos/assunto-inexistente', '/pf/comunicacoes/999999']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { name:'Recurso indisponível' })).toBeVisible();
  }
  await page.goto('/pf/noticias?page=101');
  await expect(page.getByRole('heading', { name:'Parâmetros inválidos' })).toBeVisible();
  for (const [port, message] of [
    ['3087','Confira as variáveis privadas'],
    ['3088','O WordPress recusou a credencial'],
    ['3089','Confira se o WordPress está disponível'],
  ]) {
    const response = await request.get('http://127.0.0.1:' + port + '/pf');
    expect(await response.text()).toContain(message);
  }
});

test('uma nova consulta reflete edição no WordPress descartável', async ({ page }) => {
  const configured = process.env.BLOG_HUB_TEST_FIXTURE;
  if (!configured) throw new Error('Configure a fixture DDEV do teste.');
  const cwd = realpathSync(configured);
  expect(existsSync(cwd + '/.blog-hub-test-fixture')).toBe(true);
  const site = JSON.parse(execFileSync('ddev', ['describe','-j'], { cwd, encoding:'utf8' })).raw;
  expect(site.name).toBe('blog-hub-test');
  expect(realpathSync(site.approot)).toBe(cwd);
  const wp = (...args: string[]) => execFileSync('ddev', ['exec','wp','--path=/var/www/html/www', ...args], { cwd, encoding:'utf8' }).trim();
  const raw = wp('post','list','--post_type=bh_cc_news','--name=bh-demo-campanhas','--fields=ID,post_title','--format=json');
  const item = JSON.parse(raw)[0];
  expect(Number(item.ID)).toBeGreaterThan(0);
  await page.goto(doc);
  await expect(page.getByRole('heading', { level:1, name:item.post_title })).toBeVisible();
  try {
    wp('post','update',String(item.ID),'--post_title=Noticia-atualizada-na-fixture');
    await page.reload();
    await expect(page.getByRole('heading', { level:1, name:'Noticia-atualizada-na-fixture' })).toBeVisible();
  } finally {
    wp('post','update',String(item.ID),'--post_title=' + item.post_title);
  }
});
