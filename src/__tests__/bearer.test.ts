import { describe, expect, it } from 'vitest';
import { bearerToken } from '../services/bearer.service';
describe('mobile bearer authentication',()=>{
  const token='a'.repeat(64);
  it('extracts exactly one opaque session token',()=>expect(bearerToken(`Bearer ${token}`)).toBe(token));
  it('accepts a case-insensitive auth scheme',()=>expect(bearerToken(`bearer ${token}`)).toBe(token));
  it.each([null,'',`Basic ${token}`,`Bearer ${'a'.repeat(63)}`,`Bearer ${'g'.repeat(64)}`,`Bearer ${token} extra`])('rejects malformed authorization %s',header=>expect(bearerToken(header)).toBeNull());
});
