import { redirect } from 'next/navigation';
import { db } from '@/lib/db';
import { getSession } from '@/lib/auth';
export const dynamic='force-dynamic';
export default async function Page() {
  const session=await getSession('child');if(!session?.familyId) redirect('/login/child');
  const family=await db.family.findUnique({where:{id:session.familyId}});if(!family?.parentId)redirect('/login/child');
  redirect(`/child/${family.code}`);
}
