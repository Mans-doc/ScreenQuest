import { randomInt, timingSafeEqual } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { db } from './db';
import { AccessError, logout, requireSession, sessionResponse, throttle } from './auth';
import { hashPassword, hashToken, newPairingCode, newToken, normalizeEmail, validateName, validatePassword, verifyPassword, type Role } from '@/services/auth.service';

type Body = Record<string, unknown>;
export const ACCOUNT_ACTIONS = ['register','parent-login','pair-child','login','logout','add-child','invite-child','disconnect-child'];
export async function accountAction(action:string,b:Body,req:NextRequest) {
  if (action==='logout') {
    if (!['parent','child','admin'].includes(String(b.role))) throw new AccessError('Неизвестная роль.',400);
    return logout(b.role as Role,req);
  }
  if (action==='register' || action==='parent-login') {
    const email=normalizeEmail(b.email);validatePassword(b.password);
    await throttle(`email:${hashToken(email)}`);
    const found=await db.parentAccount.findUnique({where:{email}});
    let parent=found;
    if (action==='register') {
      if (found) throw new AccessError('Аккаунт с такой почтой уже существует. Войдите в него.',400);
      parent=await db.parentAccount.create({data:{email,name:validateName(b.name),passwordHash:await hashPassword(b.password)}});
    } else if (!found || !await verifyPassword(b.password,found.passwordHash)) throw new AccessError('Неверная почта или пароль.');
    return sessionResponse('parent',{parentId:parent!.id},req,{redirect:'/parent'});
  }
  if (action==='login') {
    await throttle('admin-login',20);
    const expected=process.env.ADMIN_PASSWORD;
    if (!expected) throw new AccessError('Доступ администратора ещё не настроен. Запустите npm run setup.',503);
    const a=hashToken(typeof b.password==='string'?b.password:''),c=hashToken(expected);
    if (!timingSafeEqual(Buffer.from(a),Buffer.from(c))) throw new AccessError('Неверный пароль администратора.');
    return sessionResponse('admin',{},req,{redirect:'/admin'});
  }
  if (action==='pair-child') {
    // A global backstop and a per-code limit bound guessing without trusting spoofable proxy IP headers.
    await throttle('pair-global',100);
    const code=typeof b.pairingCode==='string'?b.pairingCode.trim().toUpperCase():'';
    if (!/^[0-9A-F]{8}$/.test(code)) throw new AccessError('Введите 8 символов кода от родителя.',400);
    await throttle(`pair:${hashToken(code)}`,5);
    const family=await db.family.findUnique({where:{pairingHash:hashToken(code)}});
    if (!family?.parentId || !family.pairingExpiresAt || family.pairingExpiresAt.getTime()<=Date.now()) throw new AccessError('Код недействителен или истёк. Попросите родителя создать новый.',400);
    const claimed=await db.family.updateMany({where:{id:family.id,pairingHash:hashToken(code),pairingExpiresAt:{gt:new Date()}},data:{pairingHash:null,pairingExpiresAt:null}});
    if (!claimed.count) throw new AccessError('Код уже использован. Попросите новый.',400);
    return sessionResponse('child',{familyId:family.id},req,{redirect:`/child/${family.code}`});
  }
  const session=await requireSession('parent',req);
  const parent=await db.parentAccount.findUniqueOrThrow({where:{id:session.parentId!}});
  if (action==='add-child') {
    const childName=validateName(b.name);
    if (![2,3,4].includes(Number(b.grade))) throw new AccessError('Выберите класс: 2, 3 или 4.',400);
    const count=await db.family.count({where:{parentId:parent.id}});
    if (count>=10) throw new AccessError('Можно добавить не более 10 детей.',400);
    const pairingCode=newPairingCode();const expiresAt=new Date(Date.now()+15*60000);
    const family=await db.family.create({data:{code:newToken(),parentCode:newToken(),parentId:parent.id,parentName:parent.name,childName,childGrade:Number(b.grade),currentDay:1,pairingHash:hashToken(pairingCode),pairingExpiresAt:expiresAt,passcodes:{create:Array.from({length:7},(_,i)=>({dayNumber:i+1,passcode:String(randomInt(0,10000)).padStart(4,'0')}))}}});
    return NextResponse.json({pairingCode,expiresAt,parentCode:family.parentCode,childName});
  }
  if (typeof b.code!=='string') throw new AccessError('Выберите ребёнка.',400);
  const family=await db.family.findUnique({where:{parentCode:b.code}});
  if (!family || family.parentId!==parent.id) throw new AccessError('Нет доступа к этому ребёнку.',403);
  if (action==='disconnect-child') {
    await db.$transaction([db.authSession.deleteMany({where:{familyId:family.id,role:'child'}}),db.family.update({where:{id:family.id},data:{pairingHash:null,pairingExpiresAt:null}})]);
    return NextResponse.json({ok:true});
  }
  if (action==='invite-child') {
    const pairingCode=newPairingCode();const expiresAt=new Date(Date.now()+15*60000);
    await db.family.update({where:{id:family.id},data:{pairingHash:hashToken(pairingCode),pairingExpiresAt:expiresAt}});
    return NextResponse.json({pairingCode,expiresAt,childName:family.childName,parentCode:family.parentCode});
  }
  throw new AccessError('Неизвестное действие.',400);
}
