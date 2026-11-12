import assert from 'node:assert/strict';
import { PrismaClient } from '@prisma/client';
import { getQuiz } from '../src/services/quiz.service';
import { hashToken } from '../src/services/auth.service';
process.loadEnvFile('.env');
const db=new PrismaClient(),base=process.env.TEST_BASE_URL??'http://localhost:3000',tag=`expo-${Date.now()}`;
const emails=[`${tag}-a@example.invalid`,`${tag}-b@example.invalid`];
const tokens:string[]=[];
class Phone {
  token='';
  async request(action:string,body?:object,status=200){const res=await fetch(`${base}/api/${action}`,{method:body?'POST':'GET',headers:{'X-ScreenQuest-Client':'expo',...(this.token?{Authorization:`Bearer ${this.token}`}:{ }),...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});const data=await res.json();assert.equal(res.status,status,`${action}: ${JSON.stringify(data)}`);if(data.token){assert.equal(res.headers.get('set-cookie'),null,'Native login must not depend on cookies');this.token=data.token;tokens.push(data.token);}return data;}
}
async function run(){
  const parent=new Phone(),other=new Phone(),child=new Phone(),admin=new Phone();
  try {
    assert.equal((await new Phone().request('health')).service,'ScreenQuest');await new Phone().request('me',undefined,401);
    await parent.request('register',{email:emails[0],name:'Expo parent A',password:'Expo-test-password-123'});
    await other.request('register',{email:emails[1],name:'Expo parent B',password:'Expo-test-password-456'});
    assert.ok(parent.token);assert.equal((await parent.request('me')).role,'parent');
    const invite=await parent.request('add-child',{name:'Expo child',grade:2});
    const family=await db.family.findUniqueOrThrow({where:{parentCode:invite.parentCode}});
    assert.equal((await parent.request('me')).children.length,1);assert.equal((await other.request('me')).children.length,0);
    await other.request(`family?role=parent&code=${invite.parentCode}`,undefined,403);
    await child.request('pair-child',{pairingCode:invite.pairingCode});assert.equal((await child.request('me')).code,family.code);
    await new Phone().request('pair-child',{pairingCode:invite.pairingCode},400);
    const data=await child.request(`family?code=${family.code}`);assert.equal(data.today.passcode,null);assert.deepEqual(data.passcodes,[]);
    await child.request('bypass',{code:invite.parentCode},401);await parent.request(`family?code=${family.code}`,undefined,401);
    await child.request('quests',{code:family.code,type:'QUIZ',answers:getQuiz(2,1).map(q=>q.answer)});
    const audio='data:audio/mp4;base64,AAAAHGZ0eXBpc29tAAACAGlzb21pc28ybXA0MQ==';
    await child.request('quests',{code:family.code,type:'READING_VOICE',media:audio});
    const q=await db.questSubmission.findUniqueOrThrow({where:{familyId_dayNumber_type:{familyId:family.id,dayNumber:1,type:'READING_VOICE'}}});
    await admin.request('login',{password:process.env.ADMIN_PASSWORD});await admin.request('verify',{id:q.id,status:'APPROVED'});
    assert.equal((await child.request(`family?code=${family.code}`)).today.earnedMinutes,40);
    assert.equal((await parent.request(`family?role=parent&code=${invite.parentCode}`)).today.earnedMinutes,40);
    assert.equal((await db.questSubmission.findUniqueOrThrow({where:{id:q.id}})).mediaDataUrl,null);
    const old=child.token;await child.request('logout',{role:'child'});await child.request('me',undefined,401);
    const replay=new Phone();replay.token=old;await replay.request('me',undefined,401);
    const next=await parent.request('invite-child',{code:invite.parentCode});await child.request('pair-child',{pairingCode:next.pairingCode});
    await parent.request('disconnect-child',{code:invite.parentCode});await child.request('me',undefined,401);
    const broken=new Phone();broken.token='bad';await broken.request('me',undefined,401);
    console.log('PASS: Expo bearer login without cookies, me/restore, ownership isolation, child pairing/quests, native audio payload, moderator approval, live rewards, media deletion, logout and device revocation.');
  }finally{await db.parentAccount.deleteMany({where:{email:{in:emails}}});await db.authSession.deleteMany({where:{tokenHash:{in:tokens.map(hashToken)}}});}
}
run().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>db.$disconnect());
