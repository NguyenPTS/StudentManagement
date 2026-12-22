process.env.JWT_SECRET = "test-jwt-secret";
process.env.NODE_ENV = "test";

import request from "supertest";
import jwt from "jsonwebtoken";
import app from "../app";
import User from "../models/user.model";

jest.mock("../models/user.model", () => ({
  __esModule: true,
  default: {
    findOne: jest.fn().mockResolvedValue(null),
  },
}));

const makeToken = (role: "admin" | "teacher") =>
  jwt.sign(
    { id: "507f1f77bcf86cd799439011", email: `${role}@example.com`, role },
    process.env.JWT_SECRET!,
    { expiresIn: "1h" }
  );

describe("RBAC, Security Headers, Validation & Rate Limiting", () => {
  it("sets Helmet security headers on responses", async () => {
    const res = await request(app).get("/");
    expect(res.status).toBe(200);
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.headers["x-frame-options"]).toBe("SAMEORIGIN");
  });

  it("blocks unauthenticated access to all GET /classes* endpoints (401)", async () => {
    const validId = "507f1f77bcf86cd799439011";
    const endpoints = [
      "/classes",
      `/classes/${validId}`,
      `/classes/${validId}/students`,
      `/classes/${validId}/stats`,
    ];

    for (const url of endpoints) {
      const res = await request(app).get(url);
      expect(res.status).toBe(401);
    }
  });

  it("blocks teacher role from admin-only /users endpoints (403)", async () => {
    const teacherToken = makeToken("teacher");
    const res = await request(app)
      .get("/users")
      .set("Authorization", `Bearer ${teacherToken}`);
    expect(res.status).toBe(403);
  });

  it("returns 422 with field errors on invalid Zod payloads", async () => {
    const res = await request(app).post("/auth/register").send({
      name: "",
      email: "not-an-email",
      password: "123",
    });

    expect(res.status).toBe(422);
    expect(res.body.errors).toBeDefined();
    expect(res.body.errors.email).toBeDefined();
    expect(res.body.errors.password).toBeDefined();

    const adminToken = makeToken("admin");
    const badStudent = await request(app)
      .post("/students")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ name: "Only Name" });
    expect(badStudent.status).toBe(422);
  });

  it("enforces rate limiting on /auth/login when enabled", async () => {
    process.env.ENABLE_RATE_LIMIT_IN_TEST = "true";
    (User.findOne as jest.Mock).mockResolvedValue(null);

    try {
      let lastStatus = 0;
      for (let i = 0; i < 11; i++) {
        const res = await request(app).post("/auth/login").send({
          email: "rate@example.com",
          password: "Password123",
        });
        lastStatus = res.status;
      }
      expect(lastStatus).toBe(429);
    } finally {
      delete process.env.ENABLE_RATE_LIMIT_IN_TEST;
    }
  });
});
