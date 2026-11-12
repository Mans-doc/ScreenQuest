import { getFamilyView } from '@/lib/server';
import { notFound, redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { ParentPortal } from '@/components/parent/portal';
export const dynamic='force-dynamic';
export default async function Page({params}:{params:Promise<{code:string}>}){if(!await getSession('parent')&&!await getSession('admin'))redirect('/login/parent');const {code}=await params;try {const data=await getFamilyView(code,true);return <ParentPortal code={code} initial={JSON.parse(JSON.stringify(data))}/>;}catch{notFound();}}
