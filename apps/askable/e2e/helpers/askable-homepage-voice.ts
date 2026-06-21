import { expect, type Page } from '@playwright/test';

/** Askable marketing homepage uses embedded AskableDemo, not the floating embed script. */
export function isEmbeddedHomepageDemoUrl(url: string): boolean {
  try {
    const { hostname, pathname } = new URL(url);
    const isLocal = hostname === 'localhost' || hostname === '127.0.0.1';
    const isAskableProd = hostname === 'askable.gentic.in';
    return (isLocal || isAskableProd) && (pathname === '/' || pathname === '');
  } catch {
    return false;
  }
}

/** Start voice on homepage v2 hero (Talk to Askable → ws-session). */
export async function startHomepageEmbeddedVoice(
  page: Page,
  options?: { sessionTimeoutMs?: number },
): Promise<void> {
  const sessionTimeoutMs = options?.sessionTimeoutMs ?? 120_000;
  await expect(page.locator('h1').first()).toBeVisible({ timeout: 20_000 });

  const talkButton = page.getByRole('button', { name: /^Talk to Askable$/i });
  await expect(talkButton).toBeVisible({ timeout: 20_000 });
  await expect(talkButton).toBeEnabled({ timeout: 30_000 });

  let wsSessionResponse: Awaited<ReturnType<Page['waitForResponse']>> | null = null;
  for (let attempt = 1; attempt <= 2; attempt++) {
    const wsSessionPromise = page.waitForResponse(
      (res) => res.url().includes('/api/playground/ws-session') && res.request().method() === 'POST',
      { timeout: sessionTimeoutMs },
    );
    await talkButton.click();
    try {
      wsSessionResponse = await wsSessionPromise;
      break;
    } catch (error) {
      if (attempt === 2) throw error;
      console.log('[e2e] ws-session not received; retrying Talk to Askable click…');
      await page.waitForTimeout(2_000);
    }
  }

  const sessionBody = (await wsSessionResponse!.json().catch(() => ({}))) as { error?: string };
  expect(
    wsSessionResponse!.ok(),
    `ws-session failed (${wsSessionResponse!.status()}): ${sessionBody.error ?? 'unknown'} — ensure askable-homepage exists in test DB (npm run test:e2e:seed-homepage-agent). If port 3000 is already in use, stop that dev server so Playwright can start one with DIRECT_URL from .env.test.`,
  ).toBe(true);

  await page.waitForFunction(
    () =>
      /Listening:|Thinking:|Agent speaking:/i.test(document.body?.innerText ?? ''),
    { timeout: sessionTimeoutMs },
  );
}

/** Start voice on customer sites that load the floating askable-ws embed. */
export async function startFloatingWidgetVoice(page: Page): Promise<void> {
  await page
    .waitForFunction(
      () =>
        typeof (window as unknown as { initAskableWSWidget?: unknown }).initAskableWSWidget ===
          'function' ||
        typeof (window as unknown as { askableWSWidget?: unknown }).askableWSWidget !== 'undefined',
      { timeout: 15_000 },
    )
    .catch(() => {
      console.log('[e2e] Widget init function not found, checking for host element…');
    });

  await page.waitForSelector('#askable-ws-widget-host', { timeout: 20_000 }).catch(async () => {
    const widgetExists = await page.evaluate(
      () => typeof (window as unknown as { askableWSWidget?: unknown }).askableWSWidget !== 'undefined',
    );
    if (widgetExists) {
      await page.waitForTimeout(3000);
    }
  });

  const widgetHost = page.locator('#askable-ws-widget-host').first();
  await expect(widgetHost).toBeVisible({ timeout: 10_000 });
  await clickFloatingWidgetMic(page);
}

export async function clickFloatingWidgetMic(page: Page): Promise<void> {
  const micButtonResult = await page.evaluate(() => {
    const host = document.querySelector('#askable-ws-widget-host');
    if (!host) return { clicked: false, error: 'host not found' };
    const shadowRoot = host.shadowRoot;
    if (!shadowRoot) return { clicked: false, error: 'shadowRoot not found' };
    const micButton =
      (shadowRoot.querySelector('button[aria-label="Start voice conversation"]') as HTMLButtonElement | null) ??
      (shadowRoot.querySelector('button.askable-mic-button') as HTMLButtonElement | null);
    if (!micButton) return { clicked: false, error: 'mic button not found' };
    micButton.click();
    return { clicked: true, error: null };
  });

  expect(micButtonResult.clicked, micButtonResult.error ?? 'mic click failed').toBe(true);
}

export async function getFloatingWidgetStatus(page: Page): Promise<string> {
  return page.evaluate(() => {
    const host = document.querySelector('#askable-ws-widget-host');
    if (!host?.shadowRoot) return '';
    return host.shadowRoot.querySelector('.askable-status')?.textContent?.trim() ?? '';
  });
}

function floatingWidgetNeedsMicClick(statusText: string): boolean {
  const lower = statusText.toLowerCase();
  return (
    lower.includes('click to speak') ||
    lower.includes('click to start') ||
    lower.includes('tap to talk')
  );
}

function floatingWidgetIsActive(statusText: string): boolean {
  const lower = statusText.toLowerCase();
  return (
    lower.includes('listening') ||
    lower.includes('thinking') ||
    lower.includes('agent speaking') ||
    lower.includes('speaking')
  );
}

/** Wait until floating widget is actively listening/thinking/speaking; re-clicks mic on "Click to speak". */
export async function waitForFloatingWidgetVoiceReady(
  page: Page,
  options?: { timeoutMs?: number; clickToStartFailMs?: number; logEveryMs?: number },
): Promise<void> {
  const timeoutMs = options?.timeoutMs ?? 90_000;
  const clickToStartFailMs = options?.clickToStartFailMs ?? 25_000;
  const logEveryMs = options?.logEveryMs ?? 5_000;
  const start = Date.now();
  let clickToStartSince: number | null = null;
  let lastReclickAt = 0;
  let lastLoggedBucket = -1;

  while (Date.now() - start < timeoutMs) {
    const rawStatus = await getFloatingWidgetStatus(page);
    const elapsed = Date.now() - start;
    const bucket = Math.floor(elapsed / logEveryMs);
    if (bucket !== lastLoggedBucket) {
      console.log(`⌛ Intro poll @ ${Math.round(elapsed / 1000)}s — status: "${rawStatus || 'empty'}"`);
      lastLoggedBucket = bucket;
    }

    if (floatingWidgetNeedsMicClick(rawStatus)) {
      if (clickToStartSince === null) clickToStartSince = Date.now();
      if (Date.now() - lastReclickAt > 2000) {
        console.log('🎤 Re-clicking mic (widget awaiting user speak)...');
        await clickFloatingWidgetMic(page);
        lastReclickAt = Date.now();
      }
      if (Date.now() - clickToStartSince >= clickToStartFailMs) {
        throw new Error(`Widget stuck at "${rawStatus}" for ${clickToStartFailMs / 1000}s`);
      }
    } else {
      clickToStartSince = null;
    }

    if (floatingWidgetIsActive(rawStatus)) {
      console.log(
        `✅ Agent introduction completed ("${rawStatus}" after ${Math.round(elapsed / 1000)}s).`,
      );
      return;
    }

    await page.waitForTimeout(500);
  }

  throw new Error(`Voice widget not ready within ${timeoutMs / 1000}s`);
}

/** Resolve captured Askable WS URL from Playwright listener or in-page test hook. */
export async function resolveAskableTestWebSocketUrl(
  page: Page,
  capturedUrl: string | null,
): Promise<string | null> {
  if (capturedUrl) return capturedUrl;
  return page.evaluate(() => {
    const list = (window as unknown as { __askableTestWSInstances?: Array<{ url: string; instance: WebSocket }> })
      .__askableTestWSInstances;
    if (!list?.length) return null;
    const open = [...list].reverse().find((x) => x.instance?.readyState === WebSocket.OPEN);
    return open?.url ?? list[list.length - 1]?.url ?? null;
  });
}

export async function startVoiceInteraction(
  page: Page,
  pageUrl: string,
  options?: { sessionTimeoutMs?: number },
): Promise<'homepage-embedded' | 'floating-widget'> {
  if (isEmbeddedHomepageDemoUrl(pageUrl)) {
    console.log('[e2e] Using embedded homepage AskableDemo');
    await startHomepageEmbeddedVoice(page, options);
    return 'homepage-embedded';
  }
  console.log('[e2e] Using floating askable-ws widget embed');
  await startFloatingWidgetVoice(page);
  return 'floating-widget';
}
