'use client';
import Link from 'next/link';
import { ArrowLeft, Sparkles, ShieldCheck } from 'lucide-react';
import { motion } from 'framer-motion';
import { LogoutButton } from './logout';
import type { Role } from '@/services/auth.service';
export function Owl({small=false}:{small?:boolean}) {return <svg className={small?'owl small':'owl'} viewBox="0 0 200 200" role="img" aria-label="Pip the friendly quest owl"><path d="M43 61 32 20 77 41Q100 33 123 41L168 20 158 64Q187 106 162 150Q139 179 100 176Q60 179 36 150Q12 110 43 61" fill="#58cc02"/><path d="M45 86Q50 63 78 65Q98 66 100 85Q106 61 130 65Q163 65 163 99Q160 136 100 153Q41 139 39 107" fill="#efffdc"/><ellipse cx="72" cy="93" rx="12" ry="17" fill="#234529"/><ellipse cx="131" cy="93" rx="12" ry="17" fill="#234529"/><circle cx="76" cy="87" r="4" fill="white"/><circle cx="135" cy="87" r="4" fill="white"/><path d="m88 115 13 16 13-16" fill="#ffb928"/><path d="M22 105 8 132Q24 143 39 125M174 105 191 131Q174 143 160 128" fill="#46a902"/><path d="M62 176h22M116 176h22" stroke="#f9ac21" strokeWidth="12" strokeLinecap="round"/><path d="m91 147 10 5 10-5" fill="none" stroke="#b9e986" strokeWidth="4"/></svg>}
export function Header({role='Семейные приключения',accountRole}:{role?:string;accountRole?:Role}) {return <header className="site-header"><Link className="brand" href="/"><span className="brand-mark"><Sparkles size={23}/></span>screen<span>quest</span></Link><div className="header-right"><span className="live-dot"/>{role}{accountRole&&<LogoutButton role={accountRole}/>}</div></header>}
export function Footer(){return <footer><span><ShieldCheck size={16}/> Little wins. Healthier screen habits.</span><span>Made for families · Almaty time (UTC+5)</span></footer>}
export function Back({href='/',label='На главную'}:{href?:string;label?:string}){return <Link href={href} className="back"><ArrowLeft size={16}/>{label}</Link>}
export function Rise({children,delay=0}:{children:React.ReactNode;delay?:number}){return <motion.div initial={{opacity:0,y:16}} animate={{opacity:1,y:0}} transition={{duration:.35,delay}}>{children}</motion.div>}
export function Confetti(){return <div className="confetti" aria-hidden="true">{Array.from({length:24},(_,i)=><i key={i} style={{left:`${i*4.2}%`,background:['#58cc02','#ffca3a','#5eb8fa','#fe8eb4'][i%4],animationDelay:`${i%5*.13}s`,transform:`rotate(${i*21}deg)`}}/>)}</div>}
