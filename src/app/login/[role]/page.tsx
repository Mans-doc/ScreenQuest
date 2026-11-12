import { notFound, redirect } from 'next/navigation';
import { AuthForms } from '@/components/auth-forms';
import { getSession } from '@/lib/auth';
import type { Role } from '@/services/auth.service';
export const dynamic='force-dynamic';
export default async function Page({params}:{params:Promise<{role:string}>}) {
  const {role}=await params;
  if (!['parent','child','admin'].includes(role)) notFound();
  if (await getSession(role as Role)) redirect(`/${role}`);
  return <AuthForms role={role as Role} adminConfigured={!!process.env.ADMIN_PASSWORD}/>;
}
