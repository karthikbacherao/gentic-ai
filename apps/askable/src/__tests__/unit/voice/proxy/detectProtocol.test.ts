import { describe, it, expect } from 'vitest';
import { detectProtocol } from '@/lib/websocket/voice-proxy';

// UT-VP-003-ish: ensure protocol detection behaves correctly based on URL and User-Agent
describe('voice-proxy detectProtocol', () => {
  it('defaults to website protocol when no exotel hints are present', () => {
    const protocol = detectProtocol({ url: '/ws', headers: { 'user-agent': 'Mozilla/5.0' } });
    expect(protocol).toBe('website');
  });

  it('detects exotel protocol when URL contains /exotel', () => {
    const protocol = detectProtocol({ url: '/ws/exotel', headers: { 'user-agent': 'Mozilla/5.0' } });
    expect(protocol).toBe('exotel');
  });

  it('detects exotel protocol when query param exotel=true is present', () => {
    const protocol = detectProtocol({ url: '/ws?exotel=true', headers: { 'user-agent': 'Mozilla/5.0' } });
    expect(protocol).toBe('exotel');
  });

  it('detects exotel protocol from User-Agent header', () => {
    const protocol = detectProtocol({ url: '/ws', headers: { 'user-agent': 'Exotel-Client/1.0' } });
    expect(protocol).toBe('exotel');
  });
});

