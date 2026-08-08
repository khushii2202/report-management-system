import request from "supertest";
import app from "../../src/app";
import prisma from "../../src/client/prisma";
import { hashPassword } from "../../src/helpers/passwordHelper";
import { UserRole } from "@prisma/client";

const PASSWORD = "Password123!";

async function resetDatabase() {
  await prisma.refreshToken.deleteMany();
  await prisma.invite.deleteMany();
  await prisma.job.deleteMany();
  await prisma.file.deleteMany();
  await prisma.user.deleteMany();
  await prisma.tenant.deleteMany();
}

async function registerTenant(name: string, email: string) {
  const res = await request(app)
    .post("/api/v1/auth/register")
    .send({
      tenantName: name,
      email,
      password: PASSWORD,
    })
    .expect(201);

  const tenantId = res.body.data.accessibleTenants[0].tenantId;

  return {
    tenant: { id: tenantId, name, slug: name },
    user: res.body.data.user as { id: string; email: string; role: string },
    accessToken: res.body.data.accessToken as string,
  };
}

async function login(tenantId: string, email: string) {
  const res = await request(app)
    .post("/api/v1/auth/login")
    .set("X-Tenant-ID", tenantId)
    .send({ email, password: PASSWORD })
    .expect(200);

  return {
    accessToken: res.body.data.accessToken as string,
    user: res.body.data.user as { id: string; email: string; role: string },
  };
}

async function createUserInTenant(
  tenantId: string,
  email: string,
  role: UserRole
) {
  const passwordHash = await hashPassword(PASSWORD);
  return prisma.user.create({
    data: {
      tenantId,
      email: email.toLowerCase(),
      passwordHash,
      role,
    },
  });
}

describe("Auth, tenancy, and RBAC", () => {
  beforeAll(async () => {
    await prisma.$connect();
  });

  afterAll(async () => {
    await resetDatabase();
    await prisma.$disconnect();
  });

  beforeEach(async () => {
    await resetDatabase();
  });

  it("registers two separate tenants", async () => {
    const tenantA = await registerTenant("Acme Corp", "owner@acme.com");
    const tenantB = await registerTenant("Globex Inc", "owner@globex.com");

    expect(tenantA.tenant.id).not.toBe(tenantB.tenant.id);
    expect(tenantA.user.role).toBe("owner");
    expect(tenantB.user.role).toBe("owner");
  });

  it("blocks cross-tenant access when token and header mismatch", async () => {
    const tenantA = await registerTenant("Acme Corp", "owner@acme.com");
    const tenantB = await registerTenant("Globex Inc", "owner@globex.com");

    await request(app)
      .get("/api/v1/users")
      .set("X-Tenant-ID", tenantB.tenant.id)
      .set("Authorization", `Bearer ${tenantA.accessToken}`)
      .expect(403);
  });

  it("scopes user list to the authenticated tenant", async () => {
    const tenantA = await registerTenant("Acme Corp", "owner@acme.com");
    const tenantB = await registerTenant("Globex Inc", "owner@globex.com");

    const resA = await request(app)
      .get("/api/v1/users")
      .set("X-Tenant-ID", tenantA.tenant.id)
      .set("Authorization", `Bearer ${tenantA.accessToken}`)
      .expect(200);

    const resB = await request(app)
      .get("/api/v1/users")
      .set("X-Tenant-ID", tenantB.tenant.id)
      .set("Authorization", `Bearer ${tenantB.accessToken}`)
      .expect(200);

    const emailsA = resA.body.data.users.map(
      (u: { email: string }) => u.email
    );
    const emailsB = resB.body.data.users.map(
      (u: { email: string }) => u.email
    );

    expect(emailsA).toContain("owner@acme.com");
    expect(emailsA).not.toContain("owner@globex.com");
    expect(emailsB).toContain("owner@globex.com");
    expect(emailsB).not.toContain("owner@acme.com");
  });

  it("returns 403 when a viewer attempts to list users", async () => {
    const tenantA = await registerTenant("Acme Corp", "owner@acme.com");

    await createUserInTenant(
      tenantA.tenant.id,
      "viewer@acme.com",
      UserRole.viewer
    );

    const viewerSession = await login(tenantA.tenant.id, "viewer@acme.com");

    await request(app)
      .get("/api/v1/users")
      .set("X-Tenant-ID", tenantA.tenant.id)
      .set("Authorization", `Bearer ${viewerSession.accessToken}`)
      .expect(403);
  });

  it("returns 400 when X-Tenant-ID header is missing on protected routes", async () => {
    const tenantA = await registerTenant("Acme Corp", "owner@acme.com");

    await request(app)
      .get("/api/v1/users")
      .set("Authorization", `Bearer ${tenantA.accessToken}`)
      .expect(400);
  });

  it("rotates refresh tokens on /auth/refresh", async () => {
    const agent = request.agent(app);

    const registerRes = await agent
      .post("/api/v1/auth/register")
      .send({
        tenantName: "Acme Corp",
        email: "owner@acme.com",
        password: PASSWORD,
      })
      .expect(201);

    const userId = registerRes.body.data.user.id as string;

    const refreshRes = await agent.post("/api/v1/auth/refresh").expect(200);

    expect(refreshRes.body.data.accessToken).toBeDefined();
    expect(refreshRes.body.data.user.tenantId).toBe(
      registerRes.body.data.accessibleTenants[0].tenantId
    );

    const tokenCount = await prisma.refreshToken.count({
      where: { userId },
    });
    expect(tokenCount).toBe(1);
  });
});
