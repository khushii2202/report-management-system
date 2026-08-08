import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient({ log: ['query'] });

async function main() {
  try {
    const files = await prisma.file.findMany({
      where: {
        tenantId: "some-tenant-id",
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
