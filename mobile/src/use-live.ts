import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { api } from './api';
export function useLive<T>(path:string,initial:T) {
  const [data,setData]=useState(initial),[error,setError]=useState(''),[loading,setLoading]=useState(true);
  const mounted=useRef(true),inflight=useRef(false);
  const refresh=useCallback(async()=>{
    if(inflight.current)return;inflight.current=true;
    try{const next=await api<T>(path);if(mounted.current){setData(next);setError('');}}
    catch(e){if(mounted.current)setError((e as Error).message);}
    finally{inflight.current=false;if(mounted.current)setLoading(false);}
  },[path]);
  useEffect(()=>{mounted.current=true;void refresh();const timer=setInterval(()=>{if(AppState.currentState==='active')void refresh();},5000);const listener=AppState.addEventListener('change',state=>{if(state==='active')void refresh();});return()=>{mounted.current=false;clearInterval(timer);listener.remove();};},[refresh]);
  return {data,error,loading,refresh};
}
