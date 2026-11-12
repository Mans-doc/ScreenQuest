import { describe, expect, it } from 'vitest';
import { isAllowedRequestOrigin } from '../services/request-origin.service';

describe('request origin validation', () => {
  const request = { requestUrl: 'http://localhost:3000/api/quests', host: 'localhost:3000', origin: 'http://localhost:3000' };
  it('accepts the local browser origin', () => expect(isAllowedRequestOrigin(request)).toBe(true));
  it('accepts 127.0.0.1 when Next uses an internal localhost URL', () => {
    expect(isAllowedRequestOrigin({ ...request, host: '127.0.0.1:3000', origin: 'http://127.0.0.1:3000' })).toBe(true);
  });
  it('accepts a phone using the server LAN address', () => {
    expect(isAllowedRequestOrigin({ ...request, host: '192.168.1.42:3000', origin: 'http://192.168.1.42:3000' })).toBe(true);
  });
  it('rejects foreign sites, different ports and protocols, and opaque origins', () => {
    for (const origin of ['https://evil.example', 'http://localhost:3001', 'https://localhost:3000', 'null', '', 'http://localhost:3000.evil.example', 'http://localhost:3000/path']) {
      expect(isAllowedRequestOrigin({ ...request, origin })).toBe(false);
    }
  });
  it('uses the actual Host instead of allowing the internal origin as an alternative', () => {
    expect(isAllowedRequestOrigin({ ...request, host: '192.168.1.42:3000' })).toBe(false);
  });
  it('supports an explicitly configured HTTPS origin behind a proxy', () => {
    expect(isAllowedRequestOrigin({ ...request, origin: 'https://quests.example', publicOrigin: 'https://quests.example' })).toBe(true);
    expect(isAllowedRequestOrigin({ ...request, publicOrigin: 'https://quests.example' })).toBe(false);
  });
  it('rejects invalid public origin configuration', () => {
    expect(isAllowedRequestOrigin({ ...request, publicOrigin: 'not-a-url' })).toBe(false);
  });
  it('permits non-browser clients without an Origin header', () => {
    expect(isAllowedRequestOrigin({ ...request, origin: null })).toBe(true);
  });
});
