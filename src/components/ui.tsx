'use client';
import Link from 'next/link';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { motion } from 'framer-motion';
import { LogoutButton } from './logout';
import type { Role } from '@/services/auth.service';

export function Penguin({ small = false }: { small?: boolean }) {
  return (
    <svg
      className={small ? 'owl small' : 'owl'}
      viewBox="0 0 120 120"
      role="img"
      aria-label="Пип, пингвин-помощник"
    >
      <circle cx="60" cy="60" r="56" fill="#DBEAFE" />
      <circle cx="25" cy="34" r="3" fill="#FFFFFF" opacity="0.95" />
      <circle cx="96" cy="84" r="2.5" fill="#FFFFFF" opacity="0.9" />
      <ellipse cx="60" cy="70" rx="34" ry="40" fill="#0F172A" />
      <ellipse cx="29" cy="72" rx="9" ry="22" fill="#0F172A" transform="rotate(-18 29 72)" />
      <ellipse cx="91" cy="72" rx="9" ry="22" fill="#0F172A" transform="rotate(18 91 72)" />
      <ellipse cx="60" cy="78" rx="23" ry="28" fill="#FFFFFF" />
      <ellipse cx="47" cy="48" rx="10" ry="11" fill="#FFFFFF" />
      <ellipse cx="73" cy="48" rx="10" ry="11" fill="#FFFFFF" />
      <circle cx="49" cy="49" r="4.5" fill="#0F172A" />
      <circle cx="71" cy="49" r="4.5" fill="#0F172A" />
      <circle cx="50.5" cy="47" r="1.3" fill="#FFFFFF" />
      <circle cx="72.5" cy="47" r="1.3" fill="#FFFFFF" />
      <path d="M53 59 Q60 56 67 59 L60 68 Z" fill="#F59E0B" />
      <path d="M39 70 Q60 78 81 70 L77 78 Q60 84 43 78 Z" fill="#EC4899" />
      <path d="M72 77 L79 88 L69 83 Z" fill="#DB2777" />
      <ellipse cx="44" cy="108" rx="11" ry="5" fill="#F59E0B" />
      <ellipse cx="76" cy="108" rx="11" ry="5" fill="#F59E0B" />
    </svg>
  );
}

export const Owl = Penguin;

export function BrandMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <svg width="28" height="28" viewBox="0 0 100 100">
        <path
          d="M43 24 C36 18 22 20 19 29 C15 39 28 43 37 48 C47 54 43 68 32 71 C25 73 18 70 16 64"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="8.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="60" cy="46" r="16" fill="none" stroke="#FFFFFF" strokeWidth="8.5" />
        <path d="M71 58 L82 69" fill="none" stroke="#FDE68A" strokeWidth="8.5" strokeLinecap="round" />
      </svg>
    </span>
  );
}

export function Header({
  role = 'Семейные приключения',
  accountRole,
}: {
  role?: string;
  accountRole?: Role;
}) {
  return (
    <header className="site-header">
      <Link className="brand" href="/">
        <BrandMark />
        Screen<span>Quest</span>
      </Link>
      <div className="header-right">
        <span className="live-dot" />
        {role}
        {accountRole && <LogoutButton role={accountRole} />}
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer>
      <span>
        <ShieldCheck size={16} /> Маленькие шаги. Большие победы.
      </span>
      <span>Для всей семьи · Время Алматы (UTC+5)</span>
    </footer>
  );
}

export function Back({ href = '/', label = 'На главную' }: { href?: string; label?: string }) {
  return (
    <Link href={href} className="back">
      <ArrowLeft size={16} />
      {label}
    </Link>
  );
}

export function Rise({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay }}>
      {children}
    </motion.div>
  );
}

export function Confetti() {
  return (
    <div className="confetti" aria-hidden="true">
      {Array.from({ length: 24 }, (_, i) => (
        <i
          key={i}
          style={{
            left: `${i * 4.2}%`,
            background: ['#2563EB', '#F59E0B', '#EC4899', '#7C3AED'][i % 4],
            animationDelay: `${(i % 5) * 0.13}s`,
            transform: `rotate(${i * 21}deg)`,
          }}
        />
      ))}
    </div>
  );
}
