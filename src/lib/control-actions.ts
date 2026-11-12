import { NextRequest, NextResponse } from 'next/server';
import { db } from './db';
import { AccessError, requireSession } from './auth';
import { validateApps, validateControl } from '@/services/control.service';
import { rewardSession } from '@/services/session.service';
import { hashToken, newToken } from '@/services/auth.service';
import { bearerToken } from '@/services/bearer.service';
import { getQuiz, gradeQuiz } from '@/services/quiz.service';

async function policyDevice(req:NextRequest){const token=bearerToken(req.headers.get('authorization'));const d=token?await db.childDevice.findUnique({where:{policyTokenHash:hashToken(token)}}):null;if(!d)throw new AccessError();return d;}
export async function devicePolicy(req:NextRequest){
  const d=await policyDevice(req);const f=await db.family.findUniqueOrThrow({where:{id:d.familyId}});
  const p=await db.dailyPasscode.findUniqueOrThrow({where:{familyId_dayNumber:{familyId:f.id,dayNumber:f.currentDay}}});
  return NextResponse.json({enabled:f.controlsEnabled,title:f.requiredTask,revision:f.controlRevision,deadline:p.sessionEndsAt?.getTime()??0,apps:JSON.parse(d.blockedApps).map((a:{id:string})=>a.id)},{headers:{'Cache-Control':'no-store'}});
}

async function ownFamily(req:NextRequest,code:unknown) {
  const s=await requireSession('parent',req);
  const f=typeof code==='string'?await db.family.findUnique({where:{parentCode:code}}):null;
  if(!f||f.parentId!==s.parentId)throw new AccessError('Нет доступа к этому ребёнку.',403);return f;
}
export async function controlGet(req:NextRequest) {
  const parent=req.nextUrl.searchParams.get('role')==='parent';
  const f=parent?await ownFamily(req,req.nextUrl.searchParams.get('code')):await db.family.findUniqueOrThrow({where:{id:(await requireSession('child',req)).familyId!}});
  const [devices,attempts,pass]=await Promise.all([db.childDevice.findMany({where:{familyId:f.id},orderBy:{lastSeenAt:'desc'}}),db.parentTaskAttempt.findMany({where:{familyId:f.id,status:'SUBMITTED'},orderBy:{submittedAt:'asc'}}),db.dailyPasscode.findUniqueOrThrow({where:{familyId_dayNumber:{familyId:f.id,dayNumber:f.currentDay}}})]);
  return NextResponse.json({mode:f.controlTaskMode,enabled:f.controlsEnabled,title:f.requiredTask,rewardMinutes:f.taskRewardMinutes,revision:f.controlRevision,sessionEndsAt:pass.sessionEndsAt,devices:devices.map(({policyTokenHash,...d})=>({...d,apps:JSON.parse(d.inventory),selected:JSON.parse(d.blockedApps),inventory:undefined,blockedApps:undefined})),attempts},{headers:{'Cache-Control':'private, no-store'}});
}
export const CONTROL_ACTIONS=['save-control','register-device','device-status','submit-parent-task','review-parent-task','device-policy-ack','complete-control-quiz'];
export async function controlPost(req:NextRequest,action:string,b:Record<string,unknown>) {
  if(action==='complete-control-quiz'){
    const s=await requireSession('child',req);
    const result=await db.$transaction(async tx=>{
      const f=await tx.family.findUniqueOrThrow({where:{id:s.familyId!}});
      if(!f.controlsEnabled||f.controlTaskMode!=='QUIZ')throw new AccessError('Родитель выбрал другой способ проверки.',400);
      const p=await tx.dailyPasscode.findUniqueOrThrow({where:{familyId_dayNumber:{familyId:f.id,dayNumber:f.currentDay}}});const now=new Date();
      if(p.sessionEndsAt&&p.sessionEndsAt>now)throw new AccessError('У тебя ещё есть заработанное время.',400);
      if(!Array.isArray(b.answers))throw new AccessError('Ответьте на пять вопросов.',400);
      const graded=gradeQuiz(getQuiz(f.childGrade,f.currentDay),b.answers as number[]);
      await tx.parentTaskAttempt.create({data:{familyId:f.id,title:f.requiredTask,rewardMinutes:f.taskRewardMinutes,status:graded.passed?'APPROVED':'REJECTED',resolvedAt:now}});
      if(graded.passed)await tx.dailyPasscode.update({where:{id:p.id},data:{...rewardSession(p.earnedMinutes,p.sessionEndsAt,f.taskRewardMinutes,now),unlockedAt:p.unlockedAt??now}});
      return {...graded,rewardMinutes:f.taskRewardMinutes};
    });return NextResponse.json(result);
  }
  if(action==='device-policy-ack'){
    const d=await policyDevice(req);
    if(!Number.isInteger(b.revision)||!['active','disabled','permissions_required'].includes(String(b.state)))throw new AccessError('Неверный статус.',400);
    await db.childDevice.update({where:{id:d.id},data:{appliedRevision:Number(b.revision),enforcementState:String(b.state),lastSeenAt:new Date()}});return NextResponse.json({ok:true});
  }
  if(action==='register-device'||action==='device-status') {
    const s=await requireSession('child',req);
    if(typeof b.deviceId!=='string'||!/^[a-zA-Z0-9-]{16,80}$/.test(b.deviceId))throw new AccessError('Неверный идентификатор устройства.',400);
    const old=await db.childDevice.findUnique({where:{id:b.deviceId}});
    if(old&&old.familyId!==s.familyId)throw new AccessError('Устройство уже связано с другой семьёй.',403);
    if(action==='register-device') {
      if(!['android','ios'].includes(String(b.platform)))throw new AccessError('Неподдерживаемая платформа.',400);
      const apps=validateApps(b.apps);
      const policyToken=newToken();
      await db.childDevice.upsert({where:{id:b.deviceId},create:{id:b.deviceId,familyId:s.familyId!,platform:String(b.platform),name:String(b.name??'Телефон ребёнка').slice(0,80),inventory:JSON.stringify(apps),policyTokenHash:hashToken(policyToken)},update:{inventory:JSON.stringify(apps),lastSeenAt:new Date(),policyTokenHash:hashToken(policyToken)}});
      return NextResponse.json({policyToken},{headers:{'Cache-Control':'no-store'}});
    }else{
      if(!old)throw new AccessError('Сначала подключите устройство.',400);
      if(!['unsupported','permissions_required','active','disabled','error'].includes(String(b.state))||!Number.isInteger(b.revision))throw new AccessError('Неверный статус.',400);
      await db.childDevice.update({where:{id:old.id},data:{enforcementState:String(b.state),appliedRevision:Number(b.revision),lastSeenAt:new Date()}});
    }
  }else if(action==='save-control') {
    const f=await ownFamily(req,b.code);const config=validateControl(b.enabled,b.title,b.rewardMinutes,b.mode??'QUIZ');
    if(typeof b.deviceId!=='string')throw new AccessError('Выберите устройство.',400);
    const device=await db.childDevice.findUnique({where:{id:b.deviceId}});
    if(!device||device.familyId!==f.id)throw new AccessError('Нет доступа к устройству.',403);
    const selected=validateApps(b.selected);
    const inventory=validateApps(JSON.parse(device.inventory));
    if(device.platform==='android'&&selected.some(a=>!inventory.some(i=>i.id===a.id)))throw new AccessError('Выберите приложение из списка устройства ребёнка.',400);
    if(typeof b.selectionData!=='string'||b.selectionData.length>300000)throw new AccessError('Неверные данные выбора.',400);
    await db.$transaction([db.childDevice.update({where:{id:device.id},data:{blockedApps:JSON.stringify(selected),selectionData:b.selectionData}}),db.family.update({where:{id:f.id},data:{...config,controlRevision:{increment:1}}})]);
  }else if(action==='submit-parent-task') {
    const s=await requireSession('child',req);
    await db.$transaction(async tx=>{
      const f=await tx.family.findUniqueOrThrow({where:{id:s.familyId!}});
      if(!f.controlsEnabled||f.controlTaskMode!=='PARENT_REVIEW')throw new AccessError('Это задание проверяется другим способом.',400);
      const pass=await tx.dailyPasscode.findUniqueOrThrow({where:{familyId_dayNumber:{familyId:f.id,dayNumber:f.currentDay}}});
      if(pass.sessionEndsAt&&pass.sessionEndsAt.getTime()>Date.now())throw new AccessError('У тебя ещё есть заработанное время.',400);
      if(await tx.parentTaskAttempt.count({where:{familyId:f.id,status:'SUBMITTED'}}))throw new AccessError('Родитель уже проверяет задание.',400);
      await tx.parentTaskAttempt.create({data:{familyId:f.id,title:f.requiredTask,rewardMinutes:f.taskRewardMinutes}});
    });
  }else if(action==='review-parent-task') {
    const f=await ownFamily(req,b.code);
    if(!['APPROVED','REJECTED'].includes(String(b.status)))throw new AccessError('Некорректное решение.',400);
    await db.$transaction(async tx=>{
      const q=typeof b.id==='string'?await tx.parentTaskAttempt.findUnique({where:{id:b.id}}):null;
      if(!q||q.familyId!==f.id||q.status!=='SUBMITTED')throw new AccessError('Задание уже проверено или недоступно.',400);
      const changed=await tx.parentTaskAttempt.updateMany({where:{id:q.id,status:'SUBMITTED'},data:{status:String(b.status),resolvedAt:new Date()}});
      if(!changed.count)throw new AccessError('Задание уже проверено.',400);
      if(b.status==='APPROVED') {
        const p=await tx.dailyPasscode.findUniqueOrThrow({where:{familyId_dayNumber:{familyId:f.id,dayNumber:f.currentDay}}});const now=new Date();
        await tx.dailyPasscode.update({where:{id:p.id},data:{...rewardSession(p.earnedMinutes,p.sessionEndsAt,q.rewardMinutes,now),unlockedAt:p.unlockedAt??now}});
      }
    });
  }
  return NextResponse.json({ok:true});
}
