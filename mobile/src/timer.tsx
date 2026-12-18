import { useEffect, useRef, useState } from 'react';
import { AppState, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useAudioPlayer } from 'expo-audio';
import { colors, s } from './ui';
export function Timer({endsAt,notify=false}:{endsAt:string|null;notify?:boolean}) {
  const left=()=>endsAt?Math.max(0,Math.ceil((new Date(endsAt).getTime()-Date.now())/1000)):0;
  const [seconds,setSeconds]=useState(left);const alerted=useRef(false);const player=useAudioPlayer(require('../assets/chime.wav'));
  useEffect(()=>{alerted.current=false;},[endsAt]);
  useEffect(()=>{const tick=()=>{const remaining=endsAt?Math.max(0,Math.ceil((new Date(endsAt).getTime()-Date.now())/1000)):0;setSeconds(remaining);if(notify&&remaining>0&&remaining<=300&&!alerted.current){alerted.current=true;void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(()=>{});player.seekTo(0).then(()=>player.play()).catch(()=>{});}};tick();const timer=setInterval(tick,1000);const listener=AppState.addEventListener('change',state=>{if(state==='active')tick();});return()=>{clearInterval(timer);listener.remove();};},[endsAt,notify,player]);
  return <View style={{padding:18,backgroundColor:seconds>0&&seconds<=300?colors.amberSurface:colors.ice,borderRadius:17,gap:7}}><Text style={s.timer}>{String(Math.floor(seconds/60)).padStart(2,'0')}:{String(seconds%60).padStart(2,'0')}</Text><Text style={[s.small,s.center]}>{seconds>300?'времени для приключений':seconds>0?'Осталось меньше 5 минут. Скоро пора завершать!':endsAt?'Время закончилось. Отличная работа!':'Выполни задание, чтобы запустить таймер'}</Text></View>;
}
