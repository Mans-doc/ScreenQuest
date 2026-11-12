import React, { useEffect, useRef, useState } from 'react';
import { AppState, Image, Linking, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { AudioModule, RecordingPresets, setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus, useAudioRecorder, useAudioRecorderState } from 'expo-audio';
import { File } from 'expo-file-system';
import { api } from './api';
import { Back, Brand, Btn, Card, Icon, Notice, Screen, s } from './ui';

function AudioPreview({uri}:{uri:string}) {
  const player=useAudioPlayer(uri);const state=useAudioPlayerStatus(player);
  return <Btn tone="soft" label={state.playing?'Ⅱ Пауза':' Послушать запись'} onPress={()=>{if(state.playing)player.pause();else if(state.didJustFinish)void player.seekTo(0).then(()=>player.play());else player.play();}}/>;
}
export function MediaActivity({type,code,onClose,onDone}:{type:'READING_VOICE'|'DESK_PHOTO';code:string;onClose:()=>void;onDone:()=>Promise<void>}) {
  const photo=type==='DESK_PHOTO';const [uri,setUri]=useState(''),[media,setMedia]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false),[denied,setDenied]=useState(false);
  const files=useRef(new Set<string>()),mounted=useRef(true);
  const recorder=useAudioRecorder(RecordingPresets.HIGH_QUALITY,status=>{
    if(status.url)files.current.add(status.url);
    if(!mounted.current)return;
    if(status.hasError)setError('Не удалось записать звук. Попробуйте ещё раз.');
    if(status.isFinished&&status.url){setUri(status.url);setMedia('');void setAudioModeAsync({allowsRecording:false}).catch(()=>{});}
  });
  const state=useAudioRecorderState(recorder,100);
  useEffect(()=>{mounted.current=true;const listener=AppState.addEventListener('change',next=>{if(next!=='active'&&recorder.isRecording)void recorder.stop().catch(()=>{});});return()=>{mounted.current=false;listener.remove();const clean=()=>{for(const file of files.current){try{const f=new File(file);if(f.exists)f.delete();}catch{}}};if(recorder.isRecording)void recorder.stop().catch(()=>{}).finally(clean);else clean();void setAudioModeAsync({allowsRecording:false}).catch(()=>{});};},[recorder]);
  async function start(){setBusy(true);setError('');setDenied(false);try{const permission=await AudioModule.requestRecordingPermissionsAsync();if(!permission.granted){setDenied(true);throw new Error('Разрешите микрофон в настройках телефона, чтобы записать рассказ.');}setUri('');setMedia('');await setAudioModeAsync({allowsRecording:true,playsInSilentMode:true});await recorder.prepareToRecordAsync();recorder.record({forDuration:30});}catch(e){setError((e as Error).message);}finally{setBusy(false);}}
  async function stop(){setBusy(true);try{await recorder.stop();if(recorder.uri){files.current.add(recorder.uri);setUri(recorder.uri);setMedia('');}await setAudioModeAsync({allowsRecording:false});}catch{setError('Не удалось завершить запись. Попробуйте ещё раз.');}finally{setBusy(false);}}
  async function choose(camera:boolean){setBusy(true);setError('');setDenied(false);try{
    if(camera){const permission=await ImagePicker.requestCameraPermissionsAsync();if(!permission.granted){setDenied(true);throw new Error('Разрешите камеру в настройках или выберите фото из галереи.');}}
    const result=camera?await ImagePicker.launchCameraAsync({mediaTypes:['images'],quality:.8,exif:false}):await ImagePicker.launchImageLibraryAsync({mediaTypes:['images'],quality:.8,exif:false});
    if(result.canceled)return;
    const asset=result.assets[0];const context=ImageManipulator.manipulate(asset.uri);context.resize({width:Math.min(800,asset.width)});
    const rendered=await context.renderAsync();const image=await rendered.saveAsync({format:SaveFormat.JPEG,compress:.8,base64:true});
    files.current.add(image.uri);if(!image.base64)throw new Error('Не удалось подготовить фото.');
    const payload=`data:image/jpeg;base64,${image.base64}`;if(payload.length>=6_000_000)throw new Error('Фото слишком большое. Выберите другое.');
    setUri(image.uri);setMedia(payload);
  }catch(e){setError((e as Error).message);}finally{setBusy(false);}}
  async function send(){setBusy(true);setError('');try{let payload=media;if(!photo){const file=new File(uri);if(file.size>4_000_000)throw new Error('Запись слишком большая. Запишите рассказ ещё раз.');payload=`data:audio/mp4;base64,${await file.base64()}`;}await api('quests',{code,type,media:payload});await onDone();}catch(e){setError((e as Error).message);}finally{if(mounted.current)setBusy(false);}}
  return <Screen><Brand/><Back label="К заданиям" onPress={()=>{if(!busy)onClose();}}/><Text style={s.eyebrow}>{photo?'МЕСТО ДЛЯ ИДЕЙ · +10 МИНУТ':'ИСТОРИЯ ИЗ КНИГИ · +20 МИНУТ'}</Text><Text style={s.h1}>{photo?'Покажи свой чистый стол':'Расскажи о прочитанном'}</Text><Text style={s.text}>{photo?'Убери стол. Сделай фото без лиц, имён и личных данных.':'Прочитай 10 страниц и поделись любимым моментом. На рассказ — до 30 секунд.'}</Text><Card>{photo?<><View style={{alignItems:"center"}}><Icon name="Camera"/></View><Btn label="Сделать фото" busy={busy} onPress={()=>void choose(true)}/><Btn tone="soft" label="Выбрать из галереи" disabled={busy} onPress={()=>void choose(false)}/>{uri&&<Image source={{uri}} accessibilityLabel="Предпросмотр вашего стола" style={{width:'100%',height:260,borderRadius:16,resizeMode:'contain'}}/>}</>:<><View style={{alignItems:"center"}}><Icon name="Camera"/></View><Text style={[s.timer,s.center]}>{Math.min(30,Math.floor(state.durationMillis/1000))} / 30</Text><View style={s.progress}><View style={[s.progressFill,{width:`${Math.min(100,state.durationMillis/30000*100)}%`}]}/></View><Btn label={state.isRecording?'Остановить запись':uri?'Записать заново':'Начать запись'} busy={busy} tone={state.isRecording?'amber':'green'} onPress={()=>state.isRecording?void stop():void start()}/>{uri&&!state.isRecording&&<AudioPreview key={uri} uri={uri}/>}<Text style={[s.small,s.center]}>Запись остановится через 30 секунд. Микрофон не работает в фоне.</Text></>}{error&&<Notice text={error} error/>}{denied&&<Btn tone="soft" label="Открыть настройки телефона" onPress={()=>void Linking.openSettings()}/>}<Btn label="Отправить Пипу на проверку" busy={busy} disabled={!uri||state.isRecording} onPress={()=>void send()}/></Card><Notice text="Материал увидит только администратор. После проверки он удалится с сервера. Награда придёт автоматически."/></Screen>;
}
