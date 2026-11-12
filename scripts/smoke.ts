import assert from 'node:assert/strict';
import { PrismaClient } from '@prisma/client';
import { getQuiz } from '../src/services/quiz.service';
process.loadEnvFile('.env');
const db=new PrismaClient();
const base=process.env.TEST_BASE_URL??'http://localhost:3000';
const tag=`smoke-${Date.now()}`;
const password='Smoke-test-only-password-123';
class Client {
  cookies=new Map<string,string>();
  async request(path:string,body?:object) {
    const r=await fetch(base+path,{method:body?'POST':'GET',headers:{...(body?{'Content-Type':'application/json'}:{}),Cookie:[...this.cookies].map(([k,v])=>`${k}=${v}`).join(';')},body:body?JSON.stringify(body):undefined,redirect:'manual'});
    for(const raw of r.headers.getSetCookie()) { const [name,...value]=raw.split(';')[0].split('=');if(value.join('='))this.cookies.set(name,value.join('='));else this.cookies.delete(name); }
    return r;
  }
  async post(action:string,body:object,status=200) {const r=await this.request(`/api/${action}`,body);const text=await r.text();assert.equal(r.status,status,`${action}: ${text}`);return JSON.parse(text);}
  async view(code:string,parent=false,status=200) {const r=await this.request(`/api/family?code=${code}${parent?'&role=parent':''}`);assert.equal(r.status,status);return r.json();}
}
async function run(){
  const anon=new Client(),a=new Client(),b=new Client(),child=new Client(),childB=new Client(),admin=new Client();
  const emails=[`${tag}-a@example.invalid`,`${tag}-b@example.invalid`];
  try {
    const landing=await (await anon.request('/')).text();assert.match(landing,/Я родитель/);assert.match(landing,/Я ребёнок/);assert.match(landing,/Я администратор/);assert.ok(!landing.includes('asel-parent-demo'));
    assert.equal((await anon.request('/admin')).status,307);assert.equal((await anon.request('/parent')).status,307);assert.equal((await anon.request('/api/metrics')).status,401);
    await a.post('register',{email:emails[0],password,name:'Test parent A'});
    await b.post('register',{email:emails[1],password,name:'Test parent B'});
    await anon.post('parent-login',{email:emails[0],password:'wrong-password'},401);
    const first=await a.post('add-child',{name:`Child A ${tag}`,grade:2});
    const second=await b.post('add-child',{name:`Child B ${tag}`,grade:3});
    const family=await db.family.findUniqueOrThrow({where:{parentCode:first.parentCode}});
    const other=await db.family.findUniqueOrThrow({where:{parentCode:second.parentCode}});
    assert.equal(family.currentDay,1);assert.equal(await db.questSubmission.count({where:{familyId:family.id}}),0);
    await anon.view(first.parentCode,true,401);await anon.view(family.code,false,401);
    await b.view(first.parentCode,true,403);await a.view(second.parentCode,true,403);
    await b.post('bypass',{code:first.parentCode},403);await b.post('invite-child',{code:first.parentCode},403);
    const htmlA=await (await a.request('/parent')).text();assert.ok(htmlA.includes(`Child A ${tag}`));assert.ok(!htmlA.includes(`Child B ${tag}`));
    await child.post('pair-child',{pairingCode:first.pairingCode});
    await anon.post('pair-child',{pairingCode:first.pairingCode},400);
    await childB.post('pair-child',{pairingCode:second.pairingCode});
    await child.view(other.code,false,403);await child.view(first.parentCode,true,401);
    await child.post('bypass',{code:first.parentCode},401);await a.post('quests',{code:family.code,type:'QUIZ',answers:[0,0,0,0,0]},401);
    let view=await child.view(family.code);assert.equal(view.today.passcode,null);assert.equal(view.log,null);assert.deepEqual(view.passcodes,[]);
    const answers=getQuiz(2,1).map(q=>q.answer);
    await child.post('quests',{code:family.code,type:'QUIZ',answers});await child.post('quests',{code:family.code,type:'QUIZ',answers},400);
    view=await child.view(family.code);assert.equal(view.today.earnedMinutes,20);assert.ok(view.today.passcode);assert.ok(view.today.sessionEndsAt);
    const media='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aFuoAAAAASUVORK5CYII=';
    await child.post('quests',{code:family.code,type:'DESK_PHOTO',media});
    const q=await db.questSubmission.findUniqueOrThrow({where:{familyId_dayNumber_type:{familyId:family.id,dayNumber:1,type:'DESK_PHOTO'}}});
    assert.equal((await child.request(`/api/media?id=${q.id}`)).status,401);assert.equal((await a.request(`/api/media?id=${q.id}`)).status,401);
    await admin.post('login',{password:process.env.ADMIN_PASSWORD});
    assert.equal((await admin.request(`/api/media?id=${q.id}`)).status,200);
    await admin.post('verify',{id:q.id,status:'REJECTED'});assert.equal((await db.questSubmission.findUniqueOrThrow({where:{id:q.id}})).mediaDataUrl,null);
    await child.post('quests',{code:family.code,type:'DESK_PHOTO',media});await admin.post('verify',{id:q.id,status:'APPROVED'});await admin.post('verify',{id:q.id,status:'APPROVED'},400);
    assert.equal((await child.view(family.code)).today.earnedMinutes,30);assert.equal((await db.questSubmission.findUniqueOrThrow({where:{id:q.id}})).mediaDataUrl,null);
    const metrics=await (await admin.request('/api/metrics')).json();assert.ok(metrics.families.some((f:{id:string})=>f.id===family.id));assert.ok(metrics.families.some((f:{id:string})=>f.id===other.id));
    await admin.view(first.parentCode,true);
    await a.post('bypass',{code:first.parentCode});await a.post('checkin',{code:first.parentCode,conflictFreeExit:true,parentBypassed:false});
    const log=await db.dailyLog.findUniqueOrThrow({where:{familyId_dayNumber:{familyId:family.id,dayNumber:1}}});assert.ok(log.parentBypassed);assert.ok(log.checkedInAt);
    await a.post('passcodes',{code:first.parentCode,passcodes:Array(7).fill('0876')});assert.equal((await child.view(family.code)).today.passcode,'0876');
    for(let i=1;i<7;i++)await a.post('advance',{code:first.parentCode});await a.post('commit',{code:first.parentCode,plan:'MONTHLY',confirmed:true});
    assert.ok((await db.family.findUniqueOrThrow({where:{id:family.id}})).wtpCommitted);
    const csv=await admin.request('/api/metrics?format=csv');assert.equal(csv.status,200);assert.match(await csv.text(),/Test parent A/);
    const revokedInvite=await a.post('invite-child',{code:first.parentCode});
    await a.post('disconnect-child',{code:first.parentCode});await child.view(family.code,false,401);await anon.post('pair-child',{pairingCode:revokedInvite.pairingCode},400);
    const expired=await a.post('invite-child',{code:first.parentCode});await db.family.update({where:{id:family.id},data:{pairingExpiresAt:new Date(0)}});await anon.post('pair-child',{pairingCode:expired.pairingCode},400);
    await a.post('logout',{role:'parent'});assert.equal((await a.request('/parent')).status,307);
    await a.post('parent-login',{email:emails[0].toUpperCase(),password});await a.view(first.parentCode,true);
    const switchInvite=await a.post('invite-child',{code:first.parentCode});
    const previousParentCookie=a.cookies.get('sq_parent')!;
    await a.post('pair-child',{pairingCode:switchInvite.pairingCode});
    assert.ok(!a.cookies.has('sq_parent'));assert.ok(a.cookies.has('sq_child'));
    assert.equal((await a.request('/parent')).status,307);
    const replay=new Client();replay.cookies.set('sq_parent',previousParentCookie);await replay.view(first.parentCode,true,401);
    const childToken=a.cookies.get('sq_child')!;
    await a.post('parent-login',{email:emails[0],password});assert.ok(!a.cookies.has('sq_child'));
    replay.cookies.clear();replay.cookies.set('sq_child',childToken);await replay.view(family.code,false,401);
    console.log('PASS: real registration/login, single-use pairing, expiry, revocation, two-family isolation, private pages and APIs, child-only quests, parent-only settings, admin visibility/review, media erasure, rewards, WTP and CSV.');
  } finally {
    await db.parentAccount.deleteMany({where:{email:{in:emails}}});
    // Test sessions are disposable; never revoke real users or remove real pilot observations.
    const adminToken=admin.cookies.get('sq_admin');
    if(adminToken){const {hashToken}=await import('../src/services/auth.service');await db.authSession.deleteMany({where:{tokenHash:hashToken(adminToken)}});}
  }
}
run().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>db.$disconnect());
