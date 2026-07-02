import { expect, type Page } from '@playwright/test';
import { createE2eStepLogger } from './e2e-step-log';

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

/** Parsed body from POST /api/playground/ws-session on homepage demo start. */
export interface HomepageWsSessionInfo {
  wsUrl: string;
  sessionId: string;
  model: string | null;
  status: number;
}

const HOMEPAGE_VOICE_ACTIVE_RE =
  /Listening:\s*Speak naturally|Thinking:\s*Please wait|Agent speaking:\s*avoid interrupting|Connecting to live agent/i;

/** True when homepage demo voice session is live (not idle marketing chips). */
export async function isHomepageVoiceUiActive(page: Page): Promise<boolean> {
  return page.evaluate((patternSource) => {
    const text = document.body?.innerText ?? '';
    if (new RegExp(patternSource, 'i').test(text)) return true;
    return [...document.querySelectorAll('button')].some((b) => /^Stop$/i.test(b.textContent?.trim() ?? ''));
  }, HOMEPAGE_VOICE_ACTIVE_RE.source);
}

async function readHomepageDemoUiSnapshot(page: Page): Promise<{
  buttonLabels: string[];
  stateHint: string;
  sessionError: string;
}> {
  return page.evaluate(() => {
    const buttons = [...document.querySelectorAll('button')].map((b) => b.textContent?.trim() ?? '');
    const text = document.body?.innerText ?? '';
    const hintMatch = text.match(
      /(?:Listening: Speak naturally now|Thinking: Please wait for response|Agent speaking: avoid interrupting|Connecting to live agent\.\.\.|Ready: tap mic to start|Connection issue\. Tap to retry\.)/,
    );
    const errorMatch = text.match(/Connection issue\. Tap to retry\.|ws-session failed/i);
    return {
      buttonLabels: buttons.filter((t) => /talk|stop|starting/i.test(t)),
      stateHint: hintMatch?.[0] ?? '(no state hint matched)',
      sessionError: errorMatch?.[0] ?? '',
    };
  });
}

async function waitForHomepageVoiceUiActive(
  page: Page,
  timeoutMs: number,
  log = createE2eStepLogger('[e2e:homepage-voice]'),
): Promise<void> {
  await log.withHeartbeat(
    `voice UI active (timeout ${Math.round(timeoutMs / 1000)}s)`,
    () =>
      page.waitForFunction(
        (patternSource) => {
          const text = document.body?.innerText ?? '';
          if (new RegExp(patternSource, 'i').test(text)) return true;
          return [...document.querySelectorAll('button')].some((b) =>
            /^Stop$/i.test(b.textContent?.trim() ?? ''),
          );
        },
        HOMEPAGE_VOICE_ACTIVE_RE.source,
        { timeout: timeoutMs },
      ),
    8_000,
  );
}

async function clickHomepageTalkButton(page: Page, log = createE2eStepLogger('[e2e:homepage-voice]')): Promise<void> {
  const talkButton = page.getByRole('button', { name: /^Talk to Askable$/i });
  const startingButton = page.getByRole('button', { name: /^Starting\.\.\.$/i });

  const ui = await readHomepageDemoUiSnapshot(page);
  log.step(`pre-click UI — buttons=[${ui.buttonLabels.join(', ')}] hint="${ui.stateHint}"`);

  if (await startingButton.isVisible().catch(() => false)) {
    log.step('button shows Starting… — waiting for session setup to finish');
    await log.withHeartbeat('Starting… button to clear', () =>
      startingButton.waitFor({ state: 'hidden', timeout: 120_000 }),
    );
  }

  if (await talkButton.isVisible().catch(() => false)) {
    log.step('clicking Talk to Askable');
    await talkButton.click();
    return;
  }

  if (await isHomepageVoiceUiActive(page)) {
    log.step('voice already active (no Talk button)');
    return;
  }

  log.step('Talk button not visible — waiting then clicking');
  await expect(talkButton, 'Talk to Askable button should be visible').toBeVisible({ timeout: 15_000 });
  await talkButton.click();
}

/** Start voice on homepage v2 hero (Talk to Askable → ws-session). */
export async function startHomepageEmbeddedVoice(
  page: Page,
  options?: {
    sessionTimeoutMs?: number;
    logPrefix?: string;
    /** Inject WS capture hooks immediately before click (REG-CRIT-002 pattern — not via addInitScript). */
    injectWebSocketHooks?: boolean;
  },
): Promise<HomepageWsSessionInfo> {
  const sessionTimeoutMs = options?.sessionTimeoutMs ?? 120_000;
  const log = createE2eStepLogger(options?.logPrefix ?? '[e2e:homepage-voice]');

  log.step(`start (sessionTimeoutMs=${sessionTimeoutMs})`);

  await log.withHeartbeat('h1 visible', () =>
    expect(page.locator('h1').first()).toBeVisible({ timeout: 20_000 }),
  );

  const talkButton = page.getByRole('button', { name: /Talk to Askable/i });
  await log.withHeartbeat('Talk to Askable button visible', () =>
    expect(talkButton).toBeVisible({ timeout: 20_000 }),
  );
  await log.withHeartbeat('Talk to Askable button enabled', () =>
    expect(talkButton).toBeEnabled({ timeout: 30_000 }),
  );

  let wsSessionResponse: Awaited<ReturnType<Page['waitForResponse']>> | null = null;
  const matchesWsSession = (res: { url: () => string; request: () => { method: () => string } }) =>
    res.url().includes('/api/playground/ws-session') && res.request().method() === 'POST';

  const waitForWsSessionResponse = async (attempt: number): Promise<Awaited<ReturnType<Page['waitForResponse']>>> => {
    const startingButton = page.getByRole('button', { name: /^Starting\.\.\.$/i });

    if (options?.injectWebSocketHooks) {
      const { injectWebsiteVoiceBenchmarkHooks } = await import('./voice-model-benchmark-website');
      await injectWebsiteVoiceBenchmarkHooks(page);
      log.step('WebSocket benchmark hooks injected (pre-click)');
    }

  if (await startingButton.isVisible().catch(() => false)) {
      log.step(`attempt ${attempt}: fetch already in flight (Starting…) — waiting for ws-session response`);
      return page.waitForResponse(matchesWsSession, { timeout: sessionTimeoutMs });
    }

    log.step(`attempt ${attempt}: register ws-session listener → click (REG-CRIT-002 pattern)`);
    const wsSessionPromise = page.waitForResponse(matchesWsSession, { timeout: sessionTimeoutMs });
    await talkButton.click();
    return wsSessionPromise;
  };

  for (let attempt = 1; attempt <= 3; attempt++) {
    const uiBefore = await readHomepageDemoUiSnapshot(page);
    log.step(
      `ws-session attempt ${attempt}/3 — active=${await isHomepageVoiceUiActive(page)} buttons=[${uiBefore.buttonLabels.join(', ')}] hint="${uiBefore.stateHint}"`,
    );

    if (await isHomepageVoiceUiActive(page)) {
      log.step('voice UI already active — skipping ws-session POST wait');
      break;
    }

    try {
      const response = await log.withHeartbeat(
        `POST /api/playground/ws-session (attempt ${attempt}, timeout ${Math.round(sessionTimeoutMs / 1000)}s)`,
        () => waitForWsSessionResponse(attempt),
        8_000,
      );
      wsSessionResponse = response;
      log.step(`ws-session HTTP ${response.status()} (attempt ${attempt})`);
      break;
    } catch (error) {
      const uiAfter = await readHomepageDemoUiSnapshot(page);
      log.step(
        `attempt ${attempt} missed ws-session — post-click buttons=[${uiAfter.buttonLabels.join(', ')}] hint="${uiAfter.stateHint}" error="${uiAfter.sessionError}"`,
      );
      if (await isHomepageVoiceUiActive(page)) {
        log.step('voice became active without captured ws-session response');
        break;
      }
      if (attempt === 3) throw error;
      log.step('retrying after 2s…');
      await page.waitForTimeout(2_000);
    }
  }

  let sessionBody: {
    error?: string;
    wsUrl?: string;
    sessionId?: string;
    model?: string;
    playgroundModelId?: string;
  } = {};

  if (wsSessionResponse) {
    sessionBody = (await wsSessionResponse.json().catch(() => ({}))) as typeof sessionBody;
    log.step(
      `ws-session body — sessionId=${sessionBody.sessionId ?? 'n/a'} model=${sessionBody.model ?? sessionBody.playgroundModelId ?? 'n/a'} wsUrl=${sessionBody.wsUrl ? 'present' : 'missing'}`,
    );
    expect(
      wsSessionResponse.ok(),
      `ws-session failed (${wsSessionResponse.status()}): ${sessionBody.error ?? 'unknown'} — ensure askable-homepage exists in test DB (npm run test:e2e:seed-homepage-agent). If port 3000 is already in use, stop that dev server so Playwright can start one with DIRECT_URL from .env.test.`,
    ).toBe(true);
  } else if (!(await isHomepageVoiceUiActive(page))) {
    const ui = await readHomepageDemoUiSnapshot(page);
    throw new Error(
      `Homepage voice did not start and ws-session was not captured (buttons=[${ui.buttonLabels.join(', ')}] hint="${ui.stateHint}")`,
    );
  }

  await waitForHomepageVoiceUiActive(page, sessionTimeoutMs, log);

  const wsInstances = await page.evaluate(() => {
    const list =
      (window as unknown as { __askableTestWSInstances?: Array<{ url: string; instance: WebSocket }> })
        .__askableTestWSInstances ?? [];
    return list.map((x) => ({ url: x.url.split('?')[0], readyState: x.instance?.readyState }));
  });
  log.step(`captured WebSockets: ${wsInstances.length ? JSON.stringify(wsInstances) : 'none'}`);

  return {
    wsUrl: sessionBody.wsUrl?.trim() ?? '',
    sessionId: sessionBody.sessionId?.trim() ?? '',
    model: sessionBody.playgroundModelId ?? sessionBody.model ?? null,
    status: wsSessionResponse?.status() ?? 200,
  };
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
