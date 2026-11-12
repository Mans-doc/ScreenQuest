import { redirect } from 'next/navigation';
import { db } from '@/lib/db';
import { getSession } from '@/lib/auth';
import { ParentHome } from '@/components/parent/home';
export const dynamic='force-dynamic';
export default async function Page() {
  const session=await getSession('parent');if(!session?.parentId) redirect('/login/parent');
  const parent=await db.parentAccount.findUniqueOrThrow({where:{id:session.parentId},select:{name:true,families:{orderBy:{createdAt:'asc'},select:{id:true,parentCode:true,childName:true,childGrade:true,currentDay:true,sessions:{where:{role:'child',expiresAt:{gt:new Date()}},select:{id:true}}}}}});
  return <ParentHome name={parent.name} childrenData={parent.families.map(({sessions,...f})=>({...f,connected:sessions.length>0}))}/>;
}
