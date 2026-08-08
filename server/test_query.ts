import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  try {
    const files = await prisma.file.findMany({
      where: {
        uploadedBy: {
          email: { contains: 'test', mode: 'insensitive' }
        }
      }
    });
    console.log("Success! Files found:", files.length);
  } catch(e: any) {
    console.error("Error executing query:", e.message);
  } finally {
    await prisma.$disconnect();
  }
}
main();
