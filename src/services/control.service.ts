export type ControlledApp={id:string;name:string;type:'app'|'category'|'webDomain'};
const essential=new Set(['com.screenquest.app','host.exp.exponent','com.android.settings','com.android.systemui','com.android.dialer','com.google.android.dialer','com.android.emergency','com.google.android.apps.safetyhub','com.android.launcher3','com.google.android.apps.nexuslauncher']);
export function validateApps(value:unknown):ControlledApp[] {
  if(!Array.isArray(value)||value.length>250)throw new Error('Выберите не более 250 приложений.');
  return [...new Map(value.map(item=>{
    if(!item||typeof item.id!=='string'||!item.id||item.id.length>4096||typeof item.name!=='string'||item.name.length>120||!['app','category','webDomain'].includes(item.type))throw new Error('Некорректный список приложений.');
    if(essential.has(item.id))throw new Error('Телефон, настройки и ScreenQuest должны оставаться доступными.');
    return [item.id,{id:item.id,name:item.name,type:item.type} as ControlledApp] as const;
  })).values()];
}
export function validateControl(enabled:unknown,title:unknown,reward:unknown,mode:unknown='QUIZ') {
  if(typeof enabled!=='boolean'||typeof title!=='string'||!title.trim()||title.trim().length>160||!Number.isInteger(reward)||Number(reward)<5||Number(reward)>60)throw new Error('Укажите задание и награду от 5 до 60 минут.');
  if(!['QUIZ','PARENT_REVIEW'].includes(String(mode)))throw new Error('Выберите способ проверки задания.');
  return {controlsEnabled:enabled,requiredTask:title.trim(),taskRewardMinutes:Number(reward),controlTaskMode:String(mode)};
}
export function restrictionState(enabled:boolean,endsAt:Date|string|null,now=Date.now()) {
  if(!enabled)return 'disabled' as const;
  return endsAt&&new Date(endsAt).getTime()>now?'unlocked' as const:'blocked' as const;
}
