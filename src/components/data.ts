'use client';
import { useCallback, useEffect, useState } from 'react';
import type { getFamilyView, getAdminView } from '@/lib/server';
type Serialized<T> = T extends Date ? string : T extends Array<infer U> ? Serialized<U>[] : T extends object ? {[K in keyof T]:Serialized<T[K]>} : T;
export type FamilyView=Serialized<Awaited<ReturnType<typeof getFamilyView>>>;
export type AdminView=Serialized<Awaited<ReturnType<typeof getAdminView>>>;
export async function post(action:string,body:unknown){const res=await fetch(`/api/${action}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const data=await res.json();if(!res.ok)throw new Error(data.error);return data;}
export function useLive<T>(url:string,initial:T){const [data,setData]=useState(initial);const [error,setError]=useState('');const refresh=useCallback(async()=>{try{const res=await fetch(url,{cache:'no-store'});const next=await res.json();if(!res.ok)throw new Error(next.error);setData(next);setError('');}catch(e){setError(e instanceof Error?e.message:'Connection lost');}},[url]);useEffect(()=>{const id=setInterval(refresh,5000);return()=>clearInterval(id);},[refresh]);return {data,error,refresh};}
