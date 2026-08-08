import { PrismaClient } from '@prisma/client';
import * as fileService from './src/services/file.service';

const prisma = new PrismaClient({ log: ['query'] });

async function main() {
  try {
    const tenant = await prisma.tenant.findFirst();
    if (!tenant) return console.log("No tenant");
    const result = await fileService.listFiles(
      tenant.id,
      1,
      10,
      { uploadedBy: 'a' } // filter by uploadedBy
    );
    console.log("Success! Files found:", result.files.length);
  } catch(e: any) {
    console.error("Error executing query:", e.message);
  } finally {
    await prisma.$disconnect();
  }
}
main();
