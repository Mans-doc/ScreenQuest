import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Text } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import type { Me } from '../shared/mobile-api';
import { api, clearSession, hasSession, initialize, onUnauthorized } from './src/api';
import { AuthScreen } from './src/auth-screen';
import { ParentHome, ParentDetail } from './src/parent';
import { ChildScreen } from './src/child';
import { AdminScreen } from './src/admin';
import { Brand, Btn, Notice, Penguin, Screen, colors, s } from './src/ui';

function Application(){
  const [me,setMe]=useState<Me|null>(null),[loading,setLoading]=useState(true),[error,setError]=useState(''),[selected,setSelected]=useState<string|null>(null);
  const load=useCallback(async()=>{setLoading(true);setError('');try{setSelected(null);setMe(hasSession()?await api<Me>('me'):null);}catch(e){setError((e as Error).message);}finally{setLoading(false);}},[]);
  useEffect(()=>{onUnauthorized(()=>{setMe(null);setSelected(null);setError('Сессия завершена. Войдите снова или получите новый код у родителя.');});initialize().then(load).catch(e=>{setError((e as Error).message);setLoading(false);});return()=>onUnauthorized(()=>{});},[load]);
  async function logout(){try{if(me)await api('logout',{role:me.role});}catch{}finally{await clearSession();setMe(null);setSelected(null);setError('');}}
  function confirmLogout(){Alert.alert('Выйти из приложения?','Для повторного входа ребёнку понадобится новый код от родителя.',[{text:'Остаться',style:'cancel'},{text:'Выйти',style:'destructive',onPress:()=>void logout()}]);}
  if(loading)return <Screen><Brand/><Penguin large/><ActivityIndicator size="large" color={colors.primary}/><Text style={[s.text,s.center]}>Готовим ваше приключение…</Text></Screen>;
  if(error&&hasSession()&&!me)return <Screen><Brand/><Notice text={error} error/><Btn label="Повторить" onPress={()=>void load()}/><Btn tone="soft" label="Выйти и изменить подключение" onPress={()=>void logout()}/></Screen>;
  if(!me)return <AuthScreen initialError={error} onLoggedIn={load}/>;
  if(me.role==='parent')return selected?<ParentDetail key={selected} code={selected} onBack={()=>{setSelected(null);void load();}} onLogout={confirmLogout}/>:<ParentHome initial={me} onSelect={setSelected} onLogout={confirmLogout}/>;
  if(me.role==='child')return <ChildScreen key={me.code} code={me.code} onLogout={confirmLogout}/>;
  return <AdminScreen onLogout={confirmLogout}/>;
}
export default function App(){return <SafeAreaProvider><StatusBar style="dark"/><Application/></SafeAreaProvider>}
