'use client';
import { useState } from 'react';
import { KeyRound } from 'lucide-react';
import { post } from '../data';
export function ChildConnection({code}:{code:string}) {
  const [pairingCode,setPairingCode]=useState('');const [error,setError]=useState('');const [busy,setBusy]=useState(false);
  return <section className="panel"><h2><KeyRound/> Подключить ребёнка</h2><p className="muted">На устройстве ребёнка откройте главную → «Я ребёнок» и введите одноразовый код. Его кабинет покажет только его задания.</p>{pairingCode&&<><strong className="pair-code">{pairingCode}</strong><p className="muted">Действует 15 минут. Это код подключения, а не код устройства.</p></>}<button className="button soft full" disabled={busy} style={{marginTop:16}} onClick={async()=>{setBusy(true);setError('');try{const result=await post('invite-child',{code});setPairingCode(result.pairingCode);}catch(e){setError((e as Error).message);}finally{setBusy(false);}}}>{busy?'Создаём код…':'Получить новый код'}</button>{error&&<p className="error" role="alert">{error}</p>}</section>;
}
