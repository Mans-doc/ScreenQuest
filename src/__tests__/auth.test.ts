import { describe, expect, it } from 'vitest';
import { canAccessFamily, hashPassword, hashToken, newPairingCode, newToken, normalizeEmail, validateName, validatePassword, verifyPassword } from '../services/auth.service';
describe('account credentials',()=>{
  it('hashes salted passwords and rejects a wrong password',async()=>{
    const one=await hashPassword('my-secure-password'),two=await hashPassword('my-secure-password');
    expect(one).not.toBe(two);expect(one).not.toContain('my-secure-password');
    expect(await verifyPassword('my-secure-password',one)).toBe(true);
    expect(await verifyPassword('wrong-password',one)).toBe(false);
    expect(await verifyPassword('my-secure-password','broken')).toBe(false);
  });
  it('normalizes email and validates form bounds',()=>{
    expect(normalizeEmail(' Parent@Example.com ')).toBe('parent@example.com');
    expect(()=>normalizeEmail('not-an-email')).toThrow();expect(()=>validatePassword('short')).toThrow();
    expect(()=>validatePassword('a'.repeat(129))).toThrow();expect(()=>validateName(' ')).toThrow();
    expect(validateName(' Алия ')).toBe('Алия');
  });
  it('generates independent high-entropy session tokens and 8-character pairing codes',()=>{
    const a=newToken(),b=newToken();expect(a).toMatch(/^[0-9a-f]{64}$/);expect(a).not.toBe(b);
    expect(newPairingCode()).toMatch(/^[0-9A-F]{8}$/);expect(hashToken(a)).not.toBe(a);
  });
});
describe('family ownership',()=>{
  const family={id:'child-a',parentId:'parent-a'};
  it('permits a parent only their own children',()=>{
    expect(canAccessFamily('parent',{parentId:'parent-a',familyId:null},family)).toBe(true);
    expect(canAccessFamily('parent',{parentId:'parent-b',familyId:null},family)).toBe(false);
    expect(canAccessFamily('parent',{parentId:null,familyId:null},{id:'legacy',parentId:null})).toBe(false);
  });
  it('permits a child only their paired profile',()=>{
    expect(canAccessFamily('child',{parentId:null,familyId:'child-a'},family)).toBe(true);
    expect(canAccessFamily('child',{parentId:null,familyId:'child-b'},family)).toBe(false);
  });
  it('permits an administrator to view every family',()=>{
    expect(canAccessFamily('admin',{parentId:null,familyId:null},family)).toBe(true);
  });
});
