import { Platform, PermissionsAndroid } from 'react-native';
import { requireOptionalNativeModule } from 'expo-modules-core';
import * as SecureStore from 'expo-secure-store';
import { randomUUID } from 'expo-crypto';
import type { ControlledApp, ControlState } from '../../shared/mobile-api';
import { api, serverUrl } from './api';

type Blocker=typeof import('expo-app-blocker');
let library:Blocker|null=null;
const native=requireOptionalNativeModule('ExpoAppBlocker');
if(native)library=require('expo-app-blocker') as Blocker;
export const blocker=library;
export function canEnforce(){return !!library&&typeof native?.setSessionDeadline==='function';}
let deviceId='';let applied='';
export async function installationId(){if(!deviceId){deviceId=await SecureStore.getItemAsync('screenquest.device')??randomUUID();await SecureStore.setItemAsync('screenquest.device',deviceId);}return deviceId;}
const essential=new Set(['com.screenquest.app','host.exp.exponent','com.android.settings','com.android.systemui','com.android.dialer','com.google.android.dialer','com.android.emergency','com.google.android.apps.safetyhub','com.android.launcher3','com.google.android.apps.nexuslauncher']);
export async function registerControlDevice(){
  const apps:ControlledApp[]=library&&Platform.OS==='android'?(await library.getInstalledApps()).filter(a=>!essential.has(a.packageName)).map(a=>({id:a.packageName,name:a.name.slice(0,120),type:'app'})):[];
  const response=await api<{policyToken:string}>('register-device',{deviceId:await installationId(),platform:Platform.OS,name:Platform.OS==='ios'?'iPhone ребёнка':'Android ребёнка',apps});
  if(Platform.OS==='android'&&canEnforce())native!.configurePolicySync(serverUrl(),response.policyToken);
}
export async function requestControlPermissions(){
  if(!canEnforce())throw new Error('Блокировка доступна в отдельной сборке ScreenQuest. Expo Go не содержит этот нативный модуль.');
  if(Platform.OS==='ios')await native!.requestChildAuthorization();
  else if(Number(Platform.Version)>=33)await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
}
export async function syncControl(state:ControlState){
  const id=await installationId();const device=state.devices.find(d=>d.id===id);
  if(!device)return;
  let enforcement='unsupported';
  try{
    if(library&&canEnforce()){
      const permission=await library.getPermissionStatus();
      if(!state.enabled){
        if(Platform.OS==='android'){library.setBlockedApps([]);library.startMonitoring();}else library.clearAllBlocks();
        applied='';enforcement='disabled';
        await SecureStore.deleteItemAsync('screenquest.controlBound');
      }else if(!permission.allGranted)enforcement='permissions_required';
      else{
        const signature=JSON.stringify([state.revision,state.sessionEndsAt,device.selected]);
        if(signature!==applied){
          if(Platform.OS==='android'){
            library.configureAndroid({overlayTitle:'Время для задания',overlayText:state.title,notificationTitle:'Время для задания',notificationText:state.title,overlayBackgroundColor:'#f7faf3'});
            library.setBlockedApps(device.selected.filter(a=>!essential.has(a.id)).map(a=>a.id));
            native!.setSessionDeadline(state.sessionEndsAt?new Date(state.sessionEndsAt).getTime():0);
            library.startMonitoring();
          }else{
            native!.setRequiredTask(state.title);
            await library.setBlockConfiguration({isActive:true,blockedItems:device.selected.map(a=>({token:a.id,type:a.type}))});
            await native!.setSessionDeadline(state.sessionEndsAt?new Date(state.sessionEndsAt).getTime():0);
          }
          applied=signature;
        }
        enforcement='active';
        await SecureStore.setItemAsync('screenquest.controlBound','true');
      }
    }
  }catch(e){await api('device-status',{deviceId:id,state:'error',revision:state.revision});throw e;}
  await api('device-status',{deviceId:id,state:enforcement,revision:['active','disabled'].includes(enforcement)?state.revision:device.appliedRevision});
}
