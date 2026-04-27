type UrlCheck = {
  path: string;
  requireHtml?: boolean;
  checkNoindex?: boolean;
};

const baseUrl = (process.env.SEO_BASE_URL || process.env.APP_URL || 'https://askable.gentic.in').replace(/\/+$/, '');

const checks: UrlCheck[] = [
  { path: '/robots.txt' },
  { path: '/sitemap.xml' },
  { path: '/', requireHtml: true, checkNoindex: true },
  { path: '/pricing', requireHtml: true, checkNoindex: true },
  { path: '/contact', requireHtml: true, checkNoindex: true },
  { path: '/agents', requireHtml: true, checkNoindex: true },
  { path: '/industries/bfsi', requireHtml: true, checkNoindex: true },
  { path: '/industries/realestate', requireHtml: true, checkNoindex: true },
  { path: '/industries/ecommerce', requireHtml: true, checkNoindex: true },
  { path: '/industries/travel', requireHtml: true, checkNoindex: true },
];

async function run() {
  let failed = false;

  for (const item of checks) {
    const url = `${baseUrl}${item.path}`;
    try {
      const response = await fetch(url, {
        method: 'GET',
        redirect: 'follow',
        headers: {
          'User-Agent': 'AskableSEOHealthCheck/1.0',
        },
      });

      if (!response.ok) {
        console.error(`[SEO] FAIL ${item.path}: status ${response.status}`);
        failed = true;
        continue;
      }

      if (!item.requireHtml && !item.checkNoindex) {
        console.log(`[SEO] OK ${item.path}`);
        continue;
      }

      const body = await response.text();
      if (item.checkNoindex && /<meta[^>]+name=["']robots["'][^>]+content=["'][^"']*noindex/i.test(body)) {
        console.error(`[SEO] FAIL ${item.path}: contains noindex robots meta`);
        failed = true;
        continue;
      }

      if (item.requireHtml && !/<html/i.test(body)) {
        console.error(`[SEO] FAIL ${item.path}: HTML response body missing`);
        failed = true;
        continue;
      }

      console.log(`[SEO] OK ${item.path}`);
    } catch (error) {
      console.error(`[SEO] FAIL ${item.path}: request error`, error);
      failed = true;
    }
  }

  if (failed) {
    console.error('[SEO] Health check failed');
    process.exit(1);
  }

  console.log('[SEO] Health check passed');
}

run();
