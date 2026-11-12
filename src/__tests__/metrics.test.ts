import { describe, expect, it } from 'vitest';
import { calculateMetrics, decisionVerdict } from '../services/metrics.service';
import { getQuiz, gradeQuiz } from '../services/quiz.service';
import { canRevealCode, remainingSeconds, rewardSession, validPasscode } from '../services/session.service';
const family={id:'a',currentDay:7,wtpCommitted:false};
const log={familyId:'a',dayNumber:1,conflictFreeExit:true,parentBypassed:false,checkedInAt:new Date()};
describe('experiment metrics',()=>{
 it('handles empty cohorts without NaN or a false positive verdict',()=>{const m=calculateMetrics([],[],[]);expect(m.tcr).toBe(0);expect(m.verdict).toBe('MIXED');expect(m.lateTcr).toBeNull();});
 it('uses elapsed family-days for staggered cohorts',()=>{const m=calculateMetrics([family,{...family,id:'b',currentDay:2}], [{familyId:'a',dayNumber:1,type:'QUIZ',status:'APPROVED'}],[]);expect(m.familyDays).toBe(9);expect(m.tcr).toBeCloseTo(100/27);});
 it('excludes missing check-ins from CFER but counts bypasses in PBR',()=>{const m=calculateMetrics([family],[],[log,{...log,dayNumber:2,parentBypassed:true,conflictFreeExit:false,checkedInAt:null}]);expect(m.cfer).toBe(100);expect(m.pbr).toBe(50);expect(m.loggedEvenings).toBe(1);});
 it('does not count rejected, duplicate, foreign, or future quests',()=>{const q={familyId:'a',dayNumber:1,type:'QUIZ',status:'APPROVED'};const m=calculateMetrics([{...family,currentDay:1}],[q,q,{...q,status:'REJECTED',type:'READING_VOICE'},{...q,dayNumber:7},{...q,familyId:'other'}],[]);expect(m.approved).toBe(1);expect(m.tcr).toBeCloseTo(100/3);});
 it('compares early and late windows with a novelty warning',()=>{const q=Array.from({length:3},(_,i)=>({familyId:'a',dayNumber:i+1,type:'QUIZ',status:'APPROVED'}));const m=calculateMetrics([family],q,[log]);expect(m.earlyTcr).toBeCloseTo(100/3);expect(m.lateTcr).toBe(0);expect(m.noveltyWarning).toBe(true);});
 it('does not fabricate late-window data before day five',()=>{const m=calculateMetrics([{...family,currentDay:4}],[],[]);expect(m.lateTcr).toBeNull();expect(m.noveltyDelta).toBeNull();expect(m.noveltyWarning).toBe(false);});
 it('measures confirmed WTP against all participating families',()=>{expect(calculateMetrics([family,{...family,id:'b',wtpCommitted:true}],[],[]).wtp).toBe(50);});
 it.each([[60,15,70,'SUPPORTED'],[59,15,70,'MIXED'],[60,16,70,'MIXED'],[40,10,50,'MIXED'],[39.9,0,100,'WEAKENED'],[100,0,49.9,'WEAKENED'],[100,0,100,'SUPPORTED']])('applies exact decision boundaries %s %s %s',(t,p,c,result)=>{expect(decisionVerdict(Number(t),Number(p),Number(c))).toBe(result);});
 it('requires observed evenings for any conclusive verdict',()=>expect(decisionVerdict(100,0,100,false)).toBe('MIXED'));
});
describe('quiz bank and grading',()=>{
 it('provides 105 valid questions for three grades and seven days',()=>{let count=0;for(const g of [2,3,4])for(let d=1;d<=7;d++){const q=getQuiz(g,d);expect(q.filter(q=>q.subject==='Math')).toHaveLength(3);expect(q.filter(q=>q.subject==='English')).toHaveLength(2);expect(gradeQuiz(q,q.map(q=>q.answer)).score).toBe(5);q.forEach(q=>expect(q.options[q.answer]).toBeDefined());count+=q.length;}expect(count).toBe(105);});
 it('passes four and fails three',()=>{const q=getQuiz(2,1);const a=q.map(q=>q.answer);a[0]=(a[0]+1)%4;expect(gradeQuiz(q,a).passed).toBe(true);a[1]=(a[1]+1)%4;expect(gradeQuiz(q,a).passed).toBe(false);});
 it('rejects incomplete and out-of-range answers',()=>{expect(()=>gradeQuiz(getQuiz(2,1),[1])).toThrow();expect(()=>gradeQuiz(getQuiz(2,1),[9,0,0,0,0])).toThrow();expect(()=>getQuiz(1,1)).toThrow();});
});
describe('persistent session math',()=>{
 const now=new Date('2026-11-12T10:00:00Z');
 it('starts from now and extends an active deadline',()=>{const first=rewardSession(0,null,20,now);expect(first.sessionEndsAt.toISOString()).toBe('2026-11-12T10:20:00.000Z');const next=rewardSession(20,first.sessionEndsAt,20,new Date('2026-11-12T10:05:00Z'));expect(next.sessionEndsAt.toISOString()).toBe('2026-11-12T10:40:00.000Z');expect(next.earnedMinutes).toBe(40);});
 it('restarts expired timers without giving back consumed minutes',()=>{const r=rewardSession(20,new Date('2026-11-12T09:00Z'),10,now);expect(remainingSeconds(r.sessionEndsAt,now)).toBe(600);expect(remainingSeconds(new Date('2026-11-12T09:00Z'),now)).toBe(0);});
 it('supports repeating parent rewards and validates four-digit codes with leading zeroes',()=>{expect(rewardSession(50,null,10,now).earnedMinutes).toBe(60);expect(()=>rewardSession(50,null,61,now)).toThrow();expect(validPasscode('0042')).toBe(true);expect(validPasscode('123')).toBe(false);expect(validPasscode(1234)).toBe(false);});
 it('reveals only earned or bypassed codes',()=>{expect(canRevealCode(0,false)).toBe(false);expect(canRevealCode(20,false)).toBe(true);expect(canRevealCode(0,true)).toBe(true);});
});
