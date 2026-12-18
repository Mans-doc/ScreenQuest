import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import { db } from './db';
import { hashToken, newToken, sessionCookie, type Role } from '@/services/auth.service';
import { bearerToken } from '@/services/bearer.service';

export class AccessError extends Error {
  constructor(message = 'Войдите в свой аккаунт.', public status = 401) { super(message); }
}
export async function getSession(role: Role, req?: NextRequest) {
  const authorization=req?.headers.get('authorization');
  const jar = req?.cookies ?? await cookies();
  const token = authorization !== null && authorization !== undefined ? bearerToken(authorization) : jar.get(sessionCookie(role))?.value;
  if (!token || !/^[0-9a-f]{64}$/.test(token)) return null;
  const session = await db.authSession.findUnique({where:{tokenHash:hashToken(token)}});
  if (!session || session.role !== role || session.expiresAt.getTime() <= Date.now()) return null;
  return session;
}
export async function requireSession(role: Role, req?: NextRequest) {
  const session = await getSession(role, req);
  if (!session) throw new AccessError();
  return session;
}
export async function setSession(role: Role, ids: {parentId?:string;familyId?:string}, req:NextRequest, response:NextResponse) {
  const token = newToken();
  const maxAge = role === 'admin' ? 8 * 3600 : 30 * 86400;
  const previousBearer=bearerToken(req.headers.get('authorization'));
  if(previousBearer) await db.authSession.deleteMany({where:{tokenHash:hashToken(previousBearer)}});
  // One active role per browser: pairing a child's device must not leave a parent's session behind.
  for (const previousRole of ['parent','child','admin'] as const) {
    const old = req.cookies.get(sessionCookie(previousRole))?.value;
    if (old) await db.authSession.deleteMany({where:{tokenHash:hashToken(old),role:previousRole}});
    if (previousRole!==role && req.headers.get('x-screenquest-client')!=='expo') response.cookies.set(sessionCookie(previousRole),'',{maxAge:0,path:'/'});
  }
  await db.authSession.deleteMany({where:{expiresAt:{lte:new Date()}}});
  await db.authSession.create({data:{role,tokenHash:hashToken(token),...ids,expiresAt:new Date(Date.now()+maxAge*1000)}});
  if(req.headers.get('x-screenquest-client')!=='expo') response.cookies.set(sessionCookie(role),token,{httpOnly:true,sameSite:'lax',secure:(process.env.APP_ORIGIN??process.env.RENDER_EXTERNAL_URL??req.url).startsWith('https:'),maxAge,path:'/'});
  return token;
}
export async function sessionResponse(role:Role,ids:{parentId?:string;familyId?:string},req:NextRequest,payload:Record<string,unknown>) {
  const response=NextResponse.json(payload,{headers:{'Cache-Control':'no-store'}});
  const token=await setSession(role,ids,req,response);
  return req.headers.get('x-screenquest-client')==='expo'?NextResponse.json({...payload,token,role},{headers:{'Cache-Control':'no-store'}}):response;
}
export async function logout(role:Role,req:NextRequest) {
  const token = req.headers.has('authorization') ? bearerToken(req.headers.get('authorization')) : req.cookies.get(sessionCookie(role))?.value;
  if (token) await db.authSession.deleteMany({where:{tokenHash:hashToken(token),role}});
  const response=NextResponse.json({ok:true});response.cookies.set(sessionCookie(role),'',{maxAge:0,path:'/'});return response;
}
// Limits live in SQLite so separate Node workers share the same counters.
export async function throttle(key: string, limit = 10) {
  const now = new Date();
  await db.authAttempt.deleteMany({where:{key,expiresAt:{lte:now}}});
  const attempt = await db.authAttempt.upsert({where:{key},create:{key,count:1,expiresAt:new Date(Date.now()+15*60000)},update:{count:{increment:1}}});
  if (attempt.count > limit) throw new AccessError('Слишком много попыток. Попробуйте через 15 минут.',429);
}
