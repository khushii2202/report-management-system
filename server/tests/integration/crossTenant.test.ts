import request from "supertest";
import app from "../../src/app";
import prisma from "../../src/client/prisma";

describe("Cross-Tenant Data Isolation", () => {
  let tenantAId: string;
  let tenantBId: string;
  let accessTokenA: string;

  beforeAll(async () => {
    // 1. Create Tenant A
    const resA = await request(app).post("/api/v1/auth/register").send({
      tenantName: "Tenant A",
      email: "ownerA@test.com",
      password: "Password123!",
    });

    // Check if registration failed for some reason
    if (!resA.body.data || !resA.body.data.accessibleTenants) {
      console.error(resA.body);
    }

    // We removed 'tenant' from response root, so we get it from accessibleTenants
    const tenantA = resA.body.data.accessibleTenants[0];
    tenantAId = tenantA.tenantId;
    accessTokenA = resA.body.data.accessToken;

    // 2. Create Tenant B
    const resB = await request(app).post("/api/v1/auth/register").send({
      tenantName: "Tenant B",
      email: "ownerB@test.com",
      password: "Password123!",
    });
    const tenantB = resB.body.data.accessibleTenants[0];
    tenantBId = tenantB.tenantId;
  });

  afterAll(async () => {
    // Cleanup
    await prisma.invite.deleteMany();
    await prisma.refreshToken.deleteMany();
    await prisma.user.deleteMany();
    await prisma.tenant.deleteMany();
  });

  it("should not allow a user from Tenant A to access Tenant B's users list", async () => {
    // Logged in as Tenant A owner, but attempting to supply Tenant B's ID in header
    const res = await request(app)
      .get("/api/v1/users")
      .set("Authorization", `Bearer ${accessTokenA}`)
      .set("X-Tenant-ID", tenantBId);

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/Token tenant does not match X-Tenant-ID/);
  });

  it("should successfully access own tenant's users list", async () => {
    const res = await request(app)
      .get("/api/v1/users")
      .set("Authorization", `Bearer ${accessTokenA}`)
      .set("X-Tenant-ID", tenantAId);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data.users)).toBe(true);
  });
});
