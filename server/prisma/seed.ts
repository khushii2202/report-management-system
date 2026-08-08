import "dotenv/config";
import { PrismaClient, UserRole } from "@prisma/client";
import * as bcrypt from "bcrypt";
import { slugify } from "../src/helpers/slugHelper";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database...");

  // Clean existing seed data if necessary (optional, but good for idempotency)
  // We'll just create the tenant if it doesn't exist, and create the users.
  
  const tenantName = "Acme Corp";
  const slug = slugify(tenantName);
  
  let tenant = await prisma.tenant.findUnique({ where: { slug } });
  if (!tenant) {
    tenant = await prisma.tenant.create({
      data: {
        name: tenantName,
        slug,
      },
    });
    console.log(`Created tenant: ${tenantName}`);
  } else {
    console.log(`Tenant ${tenantName} already exists.`);
  }

  const password = "Password123!";
  const passwordHash = await bcrypt.hash(password, 10);

  const usersToSeed = [
    { email: "owner@acme.com", role: UserRole.owner },
    { email: "admin@acme.com", role: UserRole.admin },
    { email: "editor@acme.com", role: UserRole.editor },
    { email: "viewer@acme.com", role: UserRole.viewer },
  ];

  for (const u of usersToSeed) {
    const existing = await prisma.user.findUnique({
      where: {
        tenantId_email: {
          tenantId: tenant.id,
          email: u.email,
        },
      },
    });

    if (!existing) {
      await prisma.user.create({
        data: {
          email: u.email,
          passwordHash,
          role: u.role,
          tenantId: tenant.id,
        },
      });
      console.log(`Created ${u.role} user: ${u.email}`);
    } else {
      console.log(`User ${u.email} already exists.`);
    }
  }

  console.log("Seeding completed successfully.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
