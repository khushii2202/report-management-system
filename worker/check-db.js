const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function check() {
  const file = await prisma.file.findFirst({ orderBy: { createdAt: 'desc' } });
  console.log(file);
}
check().finally(() => prisma.$disconnect());
