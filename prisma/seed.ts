import { PrismaClient } from '@prisma/client';
const db = new PrismaClient();
async function main() {
  // Remove only the eight exact legacy fixtures. Real parent-owned data is never reset.
  const demoCodes = ['asel','nurlan','madina','yerlan','dinara','aigerim','timur','zarina'];
  const result = await db.family.deleteMany({where:{parentId:null,OR:demoCodes.map(code=>({code,parentCode:`${code}-parent-demo`}))}});
  console.log(`Removed ${result.count} legacy demo families. No sample families are created. Register a parent at /login/parent.`);
}
main().finally(() => db.$disconnect());
