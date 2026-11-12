import { createHash, randomBytes, scrypt as nodeScrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scrypt = promisify(nodeScrypt);
export type Role = 'parent' | 'child' | 'admin';
export const sessionCookie = (role: Role) => `sq_${role}`;
export const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');
export const newToken = () => randomBytes(32).toString('hex');
export function newPairingCode() { return randomBytes(4).toString('hex').toUpperCase(); }
export function normalizeEmail(value: unknown) {
  if (typeof value !== 'string') throw new Error('Укажите электронную почту.');
  const email = value.trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Проверьте адрес электронной почты.');
  return email;
}
export function validatePassword(value: unknown): asserts value is string {
  if (typeof value !== 'string' || value.length < 10 || value.length > 128) throw new Error('Пароль должен содержать от 10 до 128 символов.');
}
export function validateName(value: unknown): string {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > 60) throw new Error('Укажите имя длиной от 1 до 60 символов.');
  return value.trim();
}
export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString('hex');
  const key = await scrypt(password, salt, 64) as Buffer;
  return `scrypt:${salt}:${key.toString('hex')}`;
}
export async function verifyPassword(password: string, stored: string) {
  const [scheme, salt, hex] = stored.split(':');
  if (scheme !== 'scrypt' || !salt || !/^[0-9a-f]{128}$/.test(hex ?? '')) return false;
  const key = await scrypt(password, salt, 64) as Buffer;
  return timingSafeEqual(key, Buffer.from(hex, 'hex'));
}
export function canAccessFamily(role: Role, session: {parentId: string | null; familyId: string | null}, family: {id: string; parentId: string | null}) {
  if (role === 'admin') return true;
  if (role === 'parent') return !!family.parentId && session.parentId === family.parentId;
  return session.familyId === family.id;
}
