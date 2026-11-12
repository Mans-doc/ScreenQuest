'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { LogOut } from 'lucide-react';
import { post } from './data';
import type { Role } from '@/services/auth.service';
export function LogoutButton({role}:{role:Role}) {
  const router=useRouter();const [busy,setBusy]=useState(false);const [error,setError]=useState('');
  return <span><button className="logout-button" disabled={busy} onClick={async()=>{setBusy(true);try{await post('logout',{role});router.replace('/');router.refresh();}catch(e){setError((e as Error).message);}finally{setBusy(false);}}}><LogOut size={15}/>{busy?'Выход…':'Выйти'}</button>{error&&<small role="alert" className="error">{error}</small>}</span>;
}
