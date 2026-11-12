import { getFamilyView } from '@/lib/server';
import { notFound, redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { ChildPortal } from '@/components/child/portal';
export const dynamic='force-dynamic';
export default async function Page({params}:{params:Promise<{code:string}>}){if(!await getSession('child')&&!await getSession('admin'))redirect('/login/child');const {code}=await params;try {const data=await getFamilyView(code,false);return <ChildPortal code={code} initial={JSON.parse(JSON.stringify(data))}/>;}catch{notFound();}}
