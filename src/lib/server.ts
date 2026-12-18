import { NextRequest, NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import { db } from './db';
import { getQuiz, gradeQuiz } from '@/services/quiz.service';
import { REWARDS, rewardSession, validPasscode, canRevealCode, type QuestType } from '@/services/session.service';
import { calculateMetrics } from '@/services/metrics.service';
import { isAllowedRequestOrigin } from '@/services/request-origin.service';
import { AccessError, getSession, requireSession } from './auth';
import { ACCOUNT_ACTIONS, accountAction } from './account-actions';
import { canAccessFamily } from '@/services/auth.service';
import { CONTROL_ACTIONS, controlGet, controlPost, devicePolicy } from './control-actions';

async function requireAdmin(req: NextRequest) { await requireSession('admin',req); }
function assert(condition: unknown, message: string): asserts condition { if (!condition) throw new Error(message); }
async function familyFor(code: unknown, parent = false) {
  assert(typeof code === 'string', 'Family link required');
  const family = await db.family.findUnique({where: parent ? {parentCode:code} : {code}});
  assert(family, 'Family not found'); return family;
}
async function authorizedFamily(code: unknown, parent: boolean, req?:NextRequest, adminRead=false) {
  if (adminRead && await getSession('admin',req)) return familyFor(code,parent);
  const role=parent?'parent':'child';
  const session=await requireSession(role,req);
  const family=await familyFor(code,parent);
  if (!family.parentId || !canAccessFamily(role,session,family)) throw new AccessError('Нет доступа к этой семье.',403);
  return family;
}
async function award(tx: Prisma.TransactionClient, familyId: string, dayNumber: number, minutes: number) {
  const p = await tx.dailyPasscode.findUniqueOrThrow({where:{familyId_dayNumber:{familyId,dayNumber}}});
  const now = new Date();
  await tx.dailyPasscode.update({where:{id:p.id},data:{...rewardSession(p.earnedMinutes,p.sessionEndsAt,minutes,now),unlockedAt:p.unlockedAt??now}});
}
export async function getFamilyView(code: string, parent: boolean, req?:NextRequest) {
  const f = await authorizedFamily(code,parent,req,true);
  const parentSession=parent?await getSession('parent',req):null;
  const canManage=!!parentSession && parentSession.parentId===f.parentId;
  const [passcodes, submissions, logs] = await Promise.all([
    db.dailyPasscode.findMany({where:{familyId:f.id},orderBy:{dayNumber:'asc'}}),
    db.questSubmission.findMany({where:{familyId:f.id,dayNumber:f.currentDay},select:{id:true,type:true,status:true,score:true,dayNumber:true,rewardMinutes:true}}),
    db.dailyLog.findMany({where:{familyId:f.id}}),
  ]);
  const today = passcodes.find(p=>p.dayNumber===f.currentDay)!;
  const log = logs.find(l=>l.dayNumber===f.currentDay);
  const revealed = canRevealCode(today.earnedMinutes,log?.parentBypassed??false);
  const quiz = getQuiz(f.childGrade,f.currentDay).map(({answer: _answer,explanation: _explanation,...q})=>q);
  return {canManage,family:{controlsEnabled:f.controlsEnabled,childName:f.childName,parentName:f.parentName,childGrade:f.childGrade,currentDay:f.currentDay,wtpCommitted:parent?f.wtpCommitted:false,wtpPlan:parent?f.wtpPlan:null,baselineConflictsPerWeek:parent?f.baselineConflictsPerWeek:0}, today:{earnedMinutes:today.earnedMinutes,sessionEndsAt:today.sessionEndsAt,passcode:parent||revealed?today.passcode:null}, submissions, log:parent?log??null:null, passcodes:parent?passcodes:[], quiz};
}
export async function getAdminView() {
  const where={parentId:{not:null}};
  const [families,submissions,logs,parentTasks] = await Promise.all([db.family.findMany({where,orderBy:{createdAt:'asc'}}),db.questSubmission.findMany({where:{family:where}}),db.dailyLog.findMany({where:{family:where}}),db.parentTaskAttempt.findMany({where:{family:where},orderBy:{submittedAt:'desc'},take:100})]);
  return {metrics:calculateMetrics(families,submissions,logs),parentTasks:parentTasks.map(t=>({...t,childName:families.find(f=>f.id===t.familyId)?.childName})),families:families.map(f=>({id:f.id,parentCode:f.parentCode,childCode:f.code,parentName:f.parentName,childName:f.childName,childGrade:f.childGrade,currentDay:f.currentDay,wtpCommitted:f.wtpCommitted,...calculateMetrics([f],submissions,logs)})),queue:submissions.filter(q=>q.status==='PENDING').map(({mediaDataUrl,...q})=>({...q,hasMedia:!!mediaDataUrl,childName:families.find(f=>f.id===q.familyId)?.childName}))};
}
export async function handleGet(req: NextRequest, action: string) {
  try {
    if(action==='control')return await controlGet(req);
    if(action==='device-policy')return await devicePolicy(req);
    if(action==='health') return NextResponse.json({ok:true,service:'ScreenQuest'},{headers:{'Cache-Control':'no-store'}});
    if(action==='me') {
      const parent=await getSession('parent',req);
      if(parent?.parentId) {
        const account=await db.parentAccount.findUniqueOrThrow({where:{id:parent.parentId},select:{name:true,families:{orderBy:{createdAt:'asc'},select:{id:true,parentCode:true,childName:true,childGrade:true,currentDay:true,sessions:{where:{role:'child',expiresAt:{gt:new Date()}},select:{id:true}}}}}});
        return NextResponse.json({role:'parent',name:account.name,children:account.families.map(({sessions,...child})=>({...child,connected:sessions.length>0}))},{headers:{'Cache-Control':'private, no-store'}});
      }
      const child=await getSession('child',req);
      if(child?.familyId) {
        const family=await db.family.findUniqueOrThrow({where:{id:child.familyId}});
        return NextResponse.json({role:'child',code:family.code,childName:family.childName},{headers:{'Cache-Control':'private, no-store'}});
      }
      if(await getSession('admin',req)) return NextResponse.json({role:'admin'},{headers:{'Cache-Control':'private, no-store'}});
      throw new AccessError();
    }
    if(action==='family') return NextResponse.json(await getFamilyView(req.nextUrl.searchParams.get('code')??'',req.nextUrl.searchParams.get('role')==='parent',req),{headers:{'Cache-Control':'private, no-store'}});
    await requireAdmin(req);
    if(action==='media') {
      const q = await db.questSubmission.findUnique({where:{id:req.nextUrl.searchParams.get('id')??''}});
      assert(q?.status==='PENDING' && q.mediaDataUrl, 'Media is no longer available');
      const match = q.mediaDataUrl.match(/^data:([^;,]+)(?:;[^,]*)?;base64,(.+)$/s); assert(match,'Invalid media');
      return new NextResponse(Buffer.from(match[2],'base64'),{headers:{'Content-Type':match[1],'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
    }
    const result=await getAdminView();
    if(req.nextUrl.searchParams.get('format')==='csv') {
      const cell=(v:unknown)=>`"${String(v).replaceAll('"','""')}"`;
      const rows=[['Parent','Child','Day','TCR %','PBR %','CFER %','WTP committed'],...result.families.map(f=>[f.parentName,f.childName,f.currentDay,f.tcr.toFixed(2),f.pbr.toFixed(2),f.cfer.toFixed(2),f.wtpCommitted])];
      return new NextResponse(rows.map(row=>row.map(cell).join(',')).join('\r\n'),{headers:{'Content-Type':'text/csv','Content-Disposition':'attachment; filename="screenquest-report.csv"'}});
    }
    return NextResponse.json(result);
  } catch(e) {return failure(e);}
}
function failure(e:unknown) { const message=e instanceof Error?e.message:'Request failed'; return NextResponse.json({error:message.includes('Prisma')?'Не удалось сохранить изменения. Попробуйте ещё раз.':message},{status:e instanceof AccessError?e.status:400}); }
export async function handlePost(req: NextRequest, action: string) {
  try {
    assert(isAllowedRequestOrigin({origin:req.headers.get('origin'),host:req.headers.get('host'),requestUrl:req.url,publicOrigin:process.env.APP_ORIGIN||process.env.RENDER_EXTERNAL_URL}),'Cross-origin request rejected');
    assert(Number(req.headers.get('content-length')??0)<8_000_000,'Upload too large');
    const b=await req.json();
    assert(b && typeof b==='object' && !Array.isArray(b),'Некорректный запрос.');
    if(ACCOUNT_ACTIONS.includes(action)) return await accountAction(action,b,req);
    if(CONTROL_ACTIONS.includes(action)) return await controlPost(req,action,b);
    if(action==='verify') {
      await requireAdmin(req); assert(['APPROVED','REJECTED'].includes(b.status),'Invalid review');
      await db.$transaction(async tx=>{
        const q=await tx.questSubmission.findUniqueOrThrow({where:{id:b.id}});
        assert(q.status==='PENDING' && q.type!=='QUIZ','This submission has already been reviewed');
        const claimed=await tx.questSubmission.updateMany({where:{id:q.id,status:'PENDING'},data:{status:b.status,verifiedAt:new Date(),mediaDataUrl:null}});
        assert(claimed.count===1,'Already reviewed');
        if(b.status==='APPROVED') await award(tx,q.familyId,q.dayNumber,REWARDS[q.type as QuestType]);
      }); return NextResponse.json({ok:true});
    }
    const parent=action!=='quests'; const f=await authorizedFamily(b.code,parent,req); const dayNumber=f.currentDay; const key={familyId:f.id,dayNumber};
    if(action==='quests') {
      assert(!f.controlsEnabled,'Сейчас действуют задания, выбранные родителем. Выполни задание и отправь его родителю на проверку.');
      assert(Object.hasOwn(REWARDS,b.type),'Unknown quest'); const type=b.type as QuestType;
      const result=type==='QUIZ'?gradeQuiz(getQuiz(f.childGrade,dayNumber),b.answers):null;
      if(type!=='QUIZ') {
        assert(typeof b.media==='string' && b.media.length<6_000_000,'Choose a recording or photo under 4 MB');
        assert(type==='DESK_PHOTO'?/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(b.media):/^data:audio\/(webm|ogg|wav|mp4)(;codecs=[\w-]+)?;base64,[A-Za-z0-9+/=]+$/.test(b.media),'Unsupported media format');
      }
      await db.$transaction(async tx=>{
        const where={familyId_dayNumber_type:{...key,type}};
        const existing=await tx.questSubmission.findUnique({where});
        assert(!existing || existing.status==='REJECTED','Quest already submitted today');
        const status=result?(result.passed?'APPROVED':'REJECTED'):'PENDING';
        const data={status,score:result?.score??null,mediaDataUrl:result?null:b.media,rewardMinutes:REWARDS[type],submittedAt:new Date(),verifiedAt:result?new Date():null};
        await tx.questSubmission.upsert({where,create:{...key,type,...data},update:data});
        if(result?.passed) await award(tx,f.id,dayNumber,REWARDS[type]);
      }); return NextResponse.json(result??{ok:true});
    }
    if(action==='bypass' || action==='checkin') {
      if(action==='checkin') assert(typeof b.conflictFreeExit==='boolean' && typeof b.parentBypassed==='boolean','Answer both check-in questions');
      await db.$transaction(async tx=>{
        const old=await tx.dailyLog.findUnique({where:{familyId_dayNumber:key}});
        const parentBypassed=action==='bypass'||!!b.parentBypassed||!!old?.parentBypassed;
        const data=action==='bypass'?{parentBypassed}:{parentBypassed,conflictFreeExit:b.conflictFreeExit,checkedInAt:new Date(),loggedAt:new Date()};
        await tx.dailyLog.upsert({where:{familyId_dayNumber:key},create:{...key,...data},update:data});
        if(action==='bypass'&&f.controlsEnabled)await tx.family.update({where:{id:f.id},data:{controlsEnabled:false,controlRevision:{increment:1}}});
      });
    } else if(action==='passcodes') {
      assert(Array.isArray(b.passcodes)&&b.passcodes.length===7&&b.passcodes.every(validPasscode),'Enter seven 4-digit codes');
      await db.$transaction(b.passcodes.map((passcode:string,i:number)=>db.dailyPasscode.update({where:{familyId_dayNumber:{familyId:f.id,dayNumber:i+1}},data:{passcode}})));
    } else if(action==='commit') {
      assert(dayNumber===7,'Subscription commitments open on Day 7'); assert(['EXTENSION','MONTHLY'].includes(b.plan),'Choose a plan'); assert(b.confirmed===true,'Confirm your commitment');
      await db.family.update({where:{id:f.id},data:{wtpCommitted:true,wtpPlan:b.plan,wtpCommittedAt:new Date()}});
    } else if(action==='settings') {
      assert([2,3,4].includes(b.grade)&&Number.isInteger(b.baseline)&&b.baseline>=0&&b.baseline<=7,'Invalid family settings');
      await db.family.update({where:{id:f.id},data:{childGrade:b.grade,baselineConflictsPerWeek:b.baseline}});
    } else if(action==='advance') {
      assert(dayNumber<7,'Pilot is already on Day 7');
      const pending=await db.questSubmission.count({where:{familyId:f.id,dayNumber,status:'PENDING'}}); assert(!pending,'Review pending quests before advancing');
      await db.family.update({where:{id:f.id},data:{currentDay:{increment:1}}});
    } else throw new Error('Unknown action');
    return NextResponse.json({ok:true});
  } catch(e) {return failure(e);}
}
