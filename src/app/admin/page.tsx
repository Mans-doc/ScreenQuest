import { AdminPortal } from '@/components/admin/portal';
import { getSession } from '@/lib/auth';
import { redirect } from 'next/navigation';
export const dynamic='force-dynamic';
export default async function Page(){if(!await getSession('admin'))redirect('/login/admin');return <AdminPortal/>}
