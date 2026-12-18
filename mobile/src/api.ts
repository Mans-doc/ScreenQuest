import Constants from 'expo-constants';
import * as SecureStore from 'expo-secure-store';
import type { MobileRole } from '../../shared/mobile-api';

const SESSION_KEY='screenquest.session';
const SERVER_KEY='screenquest.server';
const SERVER_TIMEOUT_MS=120_000;
let server='';let token:string|null=null;let unauthorized:()=>void=()=>{};
export function defaultServer() {
  if(process.env.EXPO_PUBLIC_API_URL)return process.env.EXPO_PUBLIC_API_URL;
  const host=Constants.expoConfig?.hostUri;
  if(host){try{return `http://${new URL(`http://${host}`).hostname}:3000`;}catch{}}
  return 'http://192.168.1.42:3000';
}
export function normalizeServer(value:string) {
  let url:URL;try{url=new URL(value.trim());}catch{throw new Error('Введите адрес сервера, например http://192.168.1.42:3000');}
  if(!['http:','https:'].includes(url.protocol)||url.username||url.password||url.search||url.hash||!['','/'].includes(url.pathname))throw new Error('Нужен адрес http:// или https:// без пути, пароля и параметров.');
  if(!__DEV__&&url.protocol!=='https:')throw new Error('Для установленной production-версии нужен HTTPS.');
  return url.origin;
}
export function serverUrl(){return server;}
export function hasSession(){return !!token;}
export function onUnauthorized(callback:()=>void){unauthorized=callback;}
export async function initialize() {
  server=normalizeServer(await SecureStore.getItemAsync(SERVER_KEY)??defaultServer());
  const saved=await SecureStore.getItemAsync(SESSION_KEY);
  if(saved){try{const session=JSON.parse(saved);if(session.server===server&&/^[0-9a-f]{64}$/.test(session.token))token=session.token;}catch{await SecureStore.deleteItemAsync(SESSION_KEY);}}
}
export async function persistSession(value:{token:string;role:MobileRole}) {
  if(!/^[0-9a-f]{64}$/.test(value.token)||!['parent','child','admin'].includes(value.role))throw new Error('Сервер не вернул мобильную сессию. Обновите сервер ScreenQuest.');
  await SecureStore.setItemAsync(SESSION_KEY,JSON.stringify({...value,server}),{keychainAccessible:SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY});token=value.token;
}
export async function clearSession(){token=null;await SecureStore.deleteItemAsync(SESSION_KEY);}
export function mediaSource(id:string){return {uri:`${server}/api/media?id=${encodeURIComponent(id)}`,headers:{Authorization:`Bearer ${token??''}`}};}
export async function changeServer(value:string) {
  if(await SecureStore.getItemAsync('screenquest.controlBound')==='true')throw new Error('Сначала попросите родителя отключить контроль на этом устройстве. После синхронизации можно изменить сервер.');
  const next=normalizeServer(value);
  const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),SERVER_TIMEOUT_MS);
  try{const res=await fetch(`${next}/api/health`,{signal:controller.signal,credentials:'omit'});const data=await res.json();if(!res.ok||data.service!=='ScreenQuest')throw new Error('Это не сервер ScreenQuest. Проверьте адрес.');}
  catch(e){
    if(e instanceof Error&&e.message.includes('ScreenQuest'))throw e;
    if(isTimeoutError(e))throw new Error('Render не ответил за 2 минуты. Проверьте статус сервиса и адрес Render, затем попробуйте снова.');
    throw new Error('Не удалось подключиться. Проверьте адрес сервера и интернет-соединение.');
  }
  finally{clearTimeout(timeout);}
  await clearSession();await SecureStore.setItemAsync(SERVER_KEY,next);server=next;
}
export async function api<T>(action:string,body?:object):Promise<T> {
  const requestToken=token;
  const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),SERVER_TIMEOUT_MS);
  try {
    const res=await fetch(`${server}/api/${action}`,{method:body?'POST':'GET',headers:{'X-ScreenQuest-Client':'expo',...(body?{'Content-Type':'application/json'}:{}),...(requestToken?{Authorization:`Bearer ${requestToken}`}:{})},body:body?JSON.stringify(body):undefined,credentials:'omit',signal:controller.signal});
    const data=await res.json().catch(()=>{throw new Error('Сервер вернул неверный ответ. Проверьте адрес и перезапустите сервер.');});
    if(!res.ok){if(res.status===401&&requestToken&&token===requestToken){await clearSession();unauthorized();}throw new Error(data.error??'Не удалось выполнить запрос.');}
    return data;
  } catch(e) {
    if(isTimeoutError(e))throw new Error('Сервер не ответил за 2 минуты. Если это Render, дождитесь запуска сервиса и попробуйте снова.');
    if(e instanceof Error&&/Network request failed|Failed to fetch/i.test(e.message))throw new Error('Нет связи с сервером. Проверьте адрес Render в разделе «Подключение» и интернет-соединение.');
    throw e;
  } finally {clearTimeout(timeout);}
}

function isTimeoutError(error:unknown):boolean {
  let current:unknown=error;
  for(let depth=0;depth<4&&current;depth++){
    if(current instanceof Error){
      if(current.name==='AbortError'||current.name==='TimeoutError'||/timed out|timeout|aborted/i.test(current.message))return true;
      current=current.cause;
    }else if(typeof current==='string')return /timed out|timeout|aborted/i.test(current);
    else return false;
  }
  return false;
}
