import { describe, expect, it } from 'vitest';
import { restrictionState, validateApps, validateControl } from '../services/control.service';
describe('parent app-control rules',()=>{
  it('uses a server deadline and repeats restrictions after expiry',()=>{const now=Date.parse('2026-11-12T12:00:00Z');expect(restrictionState(true,null,now)).toBe('blocked');expect(restrictionState(true,new Date(now+60000),now)).toBe('unlocked');expect(restrictionState(true,new Date(now),now)).toBe('blocked');expect(restrictionState(false,null,now)).toBe('disabled');});
  it('protects phone, settings, launcher, and ScreenQuest',()=>{for(const id of ['com.android.dialer','com.android.settings','com.android.systemui','com.screenquest.app','com.google.android.apps.nexuslauncher'])expect(()=>validateApps([{id,name:'Essential',type:'app'}])).toThrow();});
  it('deduplicates selections and rejects invalid payloads',()=>{const app={id:'org.example.game',name:'Game',type:'app'};expect(validateApps([app,app])).toHaveLength(1);expect(()=>validateApps([{id:'',name:'Game',type:'app'}])).toThrow();expect(()=>validateApps([{...app,type:'unknown'}])).toThrow();});
  it('validates explicit parent rewards without trusting a child payload',()=>{expect(validateControl(true,'  Read 10 pages  ',20)).toEqual({controlsEnabled:true,requiredTask:'Read 10 pages',taskRewardMinutes:20,controlTaskMode:'QUIZ'});for(const reward of [0,4,61,NaN,1.5])expect(()=>validateControl(true,'Read',reward)).toThrow();expect(()=>validateControl(true,'',20)).toThrow();});
});
