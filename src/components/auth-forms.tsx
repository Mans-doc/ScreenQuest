'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Gamepad2, Heart, ShieldCheck } from 'lucide-react';
import { post } from './data';
import { Header, Footer, Penguin } from './ui';
import type { Role } from '@/services/auth.service';

export function AuthForms({role,adminConfigured=true}:{role:Role;adminConfigured?:boolean}) {
  const router=useRouter();const [register,setRegister]=useState(false);const [busy,setBusy]=useState(false);const [error,setError]=useState('');
  const labels={parent:{title:'Ваш семейный кабинет',text:'Только ваши дети, их успехи и настройки экранного времени.',icon:Heart},child:{title:'Приключения ждут!',text:'Попроси родителя открыть «Мои дети» и дать тебе код подключения.',icon:Gamepad2},admin:{title:'Студия администратора',text:'Семьи, проверка заданий и результаты эксперимента.',icon:ShieldCheck}};
  const info=labels[role];
  async function submit(event:React.FormEvent<HTMLFormElement>) {
    event.preventDefault();setBusy(true);setError('');const form=new FormData(event.currentTarget);
    try {
      const action=role==='child'?'pair-child':role==='admin'?'login':register?'register':'parent-login';
      const result=await post(action,Object.fromEntries(form));router.replace(result.redirect);router.refresh();
    } catch(e){setError((e as Error).message);}finally{setBusy(false);}
  }
  return <><Header role={role==='child'?'Кабинет ребёнка':role==='parent'?'Кабинет родителя':'Администратор'}/><main className="auth-shell"><section className="auth-story"><Penguin/><div className="eyebrow">МАЛЕНЬКИЕ ШАГИ. БОЛЬШИЕ ПОБЕДЫ.</div><h2>Хорошие привычки начинаются вместе.</h2><p>Родитель помогает настроить правила, ребёнок выполняет задания и получает время для игры.</p></section><section className="auth-card"><Link href="/" className="back"><ArrowLeft size={16}/> Выбрать другую роль</Link><span className={`step-icon ${role==='child'?'lavender':'mint'}`}><info.icon/></span><h1>{info.title}</h1><p>{info.text}</p>{role==='parent'&&<div className="auth-tabs"><button className={!register?'active':''} onClick={()=>{setRegister(false);setError('');}}>Войти</button><button className={register?'active':''} onClick={()=>{setRegister(true);setError('');}}>Создать аккаунт</button></div>}<form onSubmit={submit}>
    {role==='parent'&&<>{register&&<label>Ваше имя<input name="name" autoComplete="name" maxLength={60} required placeholder="Как к вам обращаться?"/></label>}<label>Электронная почта<input name="email" type="email" autoComplete="email" maxLength={254} required placeholder="you@example.com"/></label></>}
    {role==='child'?<label>Код от родителя<input className="pair-input" name="pairingCode" autoComplete="one-time-code" autoCapitalize="characters" spellCheck={false} minLength={8} maxLength={8} required placeholder="A1B2C3D4"/><small>Код действует 15 минут и используется один раз.</small></label>:<label>{role==='admin'?'Пароль администратора':'Пароль'}<input name="password" type="password" minLength={role==='parent'?10:1} maxLength={128} required autoComplete={register?'new-password':'current-password'}/>{register&&<small>От 10 символов. Не передавайте пароль ребёнку.</small>}</label>}
    {role==='admin'&&!adminConfigured&&<p className="notice">Сначала запустите <code>npm run setup</code>. Пароль администратора будет сохранён в .env.</p>}
    {error&&<p role="alert" className="notice error">{error}</p>}
    <button disabled={busy||(role==='admin'&&!adminConfigured)} className="button green full">{busy?'Подождите…':role==='child'?'Начать приключение':register?'Создать аккаунт':'Войти'}</button>
    </form>{role==='parent'&&<p className="auth-hint">После регистрации добавьте ребёнка и подключите его устройство по одноразовому коду.</p>}</section></main><Footer/></>;
}
