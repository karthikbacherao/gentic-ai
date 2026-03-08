import { describe, it, expect } from 'vitest';
import {
  buildDisplayUrlIntent,
  buildFormFieldUpdateIntent,
  getDisplayUrlIntentFromToolResponse,
  isUrlAllowedForIntent,
  getSafeUrlDomainForLog,
  DISPLAY_URL_ACTION_LABELS,
} from '@/lib/websocket/intent-messages';

describe('intent-messages', () => {
  describe('buildDisplayUrlIntent', () => {
    it('builds display-url intent with url and actionLabel', () => {
      const msg = buildDisplayUrlIntent('https://store.com/cart', 'View cart');
      expect(msg.type).toBe('intent');
      expect(msg.intent).toBe('display-url');
      expect(msg.payload.url).toBe('https://store.com/cart');
      expect(msg.payload.actionLabel).toBe('View cart');
    });

    it('defaults actionLabel to Open link when empty', () => {
      const msg = buildDisplayUrlIntent('https://x.com', '');
      expect(msg.payload.actionLabel).toBe(DISPLAY_URL_ACTION_LABELS.open_link);
    });
  });

  describe('isUrlAllowedForIntent', () => {
    it('allows https URL when origin is in allowedOrigins', () => {
      expect(isUrlAllowedForIntent('https://www.skinq.com/checkout', ['https://www.skinq.com/'])).toBe(true);
      expect(isUrlAllowedForIntent('https://store.com/cart', ['https://store.com'])).toBe(true);
    });

    it('rejects URL when origin is not in allowedOrigins', () => {
      expect(isUrlAllowedForIntent('https://evil.com/checkout', ['https://www.skinq.com/'])).toBe(false);
      expect(isUrlAllowedForIntent('https://store.com/cart', ['https://other.com'])).toBe(false);
    });

    it('rejects http URL in production (non-dev)', () => {
      expect(isUrlAllowedForIntent('http://store.com/cart', ['http://store.com'])).toBe(false);
    });

    it('rejects empty url or empty allowedOrigins', () => {
      expect(isUrlAllowedForIntent('', ['https://store.com'])).toBe(false);
      expect(isUrlAllowedForIntent('https://store.com', [])).toBe(false);
    });

    it('rejects invalid URL', () => {
      expect(isUrlAllowedForIntent('not-a-url', ['https://store.com'])).toBe(false);
    });
  });

  describe('getSafeUrlDomainForLog', () => {
    it('returns hostname for valid URL', () => {
      expect(getSafeUrlDomainForLog('https://www.skinq.com/checkout?token=secret')).toBe('www.skinq.com');
      expect(getSafeUrlDomainForLog('https://store.com/cart')).toBe('store.com');
    });

    it('returns (invalid) for empty or invalid URL', () => {
      expect(getSafeUrlDomainForLog('')).toBe('(invalid)');
      expect(getSafeUrlDomainForLog('not-a-url')).toBe('(invalid)');
    });
  });

  describe('getDisplayUrlIntentFromToolResponse', () => {
    it('returns null for failed or empty response', () => {
      expect(getDisplayUrlIntentFromToolResponse('add_to_cart', { success: false })).toBeNull();
      expect(getDisplayUrlIntentFromToolResponse('add_to_cart', {})).toBeNull();
    });

    it('returns add_to_cart intent from formUrl when no options', () => {
      const res = {
        success: true,
        formUrl: 'https://store.com/cart/add?id=1',
        cartUrl: 'https://store.com/cart',
        checkoutUrl: 'https://store.com/checkout',
      };
      const msg = getDisplayUrlIntentFromToolResponse('add_to_cart', res);
      expect(msg).not.toBeNull();
      expect(msg!.payload.url).toBe(res.formUrl);
      expect(msg!.payload.actionLabel).toBe(DISPLAY_URL_ACTION_LABELS.add_to_cart);
    });

    it('returns begin_checkout intent from begin_checkout tool', () => {
      const res = { success: true, checkoutUrl: 'https://store.com/checkout' };
      const msg = getDisplayUrlIntentFromToolResponse('begin_checkout', res);
      expect(msg).not.toBeNull();
      expect(msg!.payload.url).toBe(res.checkoutUrl);
      expect(msg!.payload.actionLabel).toBe(DISPLAY_URL_ACTION_LABELS.begin_checkout);
    });

    it('returns null when allowedOrigins provided and URL not allowed', () => {
      const res = {
        success: true,
        checkoutUrl: 'https://evil.com/checkout',
      };
      const msg = getDisplayUrlIntentFromToolResponse('begin_checkout', res, {
        allowedOrigins: ['https://www.skinq.com/'],
      });
      expect(msg).toBeNull();
    });

    it('returns intent when allowedOrigins provided and URL allowed', () => {
      const res = {
        success: true,
        checkoutUrl: 'https://www.skinq.com/checkout',
      };
      const msg = getDisplayUrlIntentFromToolResponse('begin_checkout', res, {
        allowedOrigins: ['https://www.skinq.com/'],
      });
      expect(msg).not.toBeNull();
      expect(msg!.payload.url).toBe(res.checkoutUrl);
    });

    it('returns null for unknown tool name', () => {
      expect(getDisplayUrlIntentFromToolResponse('unknown_tool', { success: true, url: 'https://x.com' })).toBeNull();
    });
  });

  describe('buildFormFieldUpdateIntent (AS-WIDGET-2-8)', () => {
    it('builds form_field_update intent with fieldName and value', () => {
      const msg = buildFormFieldUpdateIntent('email', 'user@example.com');
      expect(msg.type).toBe('intent');
      expect(msg.intent).toBe('form_field_update');
      expect(msg.payload.fieldName).toBe('email');
      expect(msg.payload.value).toBe('user@example.com');
    });

    it('trims fieldName and stringifies value', () => {
      const msg = buildFormFieldUpdateIntent('  name  ', 'Alice');
      expect(msg.payload.fieldName).toBe('name');
      expect(msg.payload.value).toBe('Alice');
    });

    it('handles null/undefined value as empty string', () => {
      const msg = buildFormFieldUpdateIntent('phone', null as any);
      expect(msg.payload.fieldName).toBe('phone');
      expect(msg.payload.value).toBe('');
    });
  });
});
