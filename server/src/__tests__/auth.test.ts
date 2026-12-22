process.env.JWT_SECRET = "test-jwt-secret";
process.env.NODE_ENV = "test";

import request from "supertest";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import app from "../app";
import User from "../models/user.model";

jest.mock("../models/user.model", () => {
  const mockModel: any = jest.fn();
  mockModel.findOne = jest.fn();
  mockModel.findById = jest.fn();
  mockModel.findByIdAndUpdate = jest.fn();
  return {
    __esModule: true,
    default: mockModel,
  };
});

const MockUser = User as unknown as jest.Mock & {
  findOne: jest.Mock;
  findById: jest.Mock;
  findByIdAndUpdate: jest.Mock;
};

describe("Auth & Session Security", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("POST /auth/register always enforces role='teacher' even when client sends role='admin'", async () => {
    MockUser.findOne.mockResolvedValue(null);
    let savedDoc: any;
    MockUser.mockImplementation((doc: any) => {
      savedDoc = {
        ...doc,
        _id: "507f1f77bcf86cd799439011",
        createdAt: new Date(),
        updatedAt: new Date(),
        save: jest.fn().mockResolvedValue(undefined),
      };
      return savedDoc;
    });

    const res = await request(app).post("/auth/register").send({
      name: "Attacker",
      email: "attacker@example.com",
      password: "Password123",
      role: "admin",
      status: "active",
    });

    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe("teacher");
    expect(res.body.user.status).toBe("active");
    expect(res.body.user.password).toBeUndefined();
    expect(savedDoc.role).toBe("teacher");
    expect(savedDoc.password).not.toBe("Password123");
    expect(await bcrypt.compare("Password123", savedDoc.password)).toBe(true);

    const cookies = res.headers["set-cookie"] as unknown as string[];
    expect(cookies).toBeDefined();
    expect(cookies[0]).toContain("access_token=");
    expect(cookies[0]).toContain("HttpOnly");
    expect(cookies[0]).toContain("SameSite=Lax");
  });

  it("POST /auth/login sets httpOnly cookie and strips password", async () => {
    const hashedPassword = await bcrypt.hash("Secret123", 10);
    MockUser.findOne.mockResolvedValue({
      _id: "507f1f77bcf86cd799439012",
      name: "Teacher A",
      email: "teacher@example.com",
      password: hashedPassword,
      role: "teacher",
      status: "active",
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const res = await request(app).post("/auth/login").send({
      email: "teacher@example.com",
      password: "Secret123",
    });

    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe("teacher@example.com");
    expect(res.body.user.password).toBeUndefined();
    expect(res.body.token).toBeTruthy();

    const cookies = res.headers["set-cookie"] as unknown as string[];
    expect(cookies[0]).toContain("access_token=");
    expect(cookies[0]).toContain("HttpOnly");
  });

  it("POST /auth/login returns 403 for blocked user and 401 for wrong password", async () => {
    const hashedPassword = await bcrypt.hash("Secret123", 10);
    MockUser.findOne.mockResolvedValueOnce({
      _id: "507f1f77bcf86cd799439013",
      email: "blocked@example.com",
      password: hashedPassword,
      role: "teacher",
      status: "blocked",
    });

    const blockedRes = await request(app).post("/auth/login").send({
      email: "blocked@example.com",
      password: "Secret123",
    });
    expect(blockedRes.status).toBe(403);

    MockUser.findOne.mockResolvedValueOnce({
      _id: "507f1f77bcf86cd799439014",
      email: "active@example.com",
      password: hashedPassword,
      role: "teacher",
      status: "active",
    });

    const wrongPwdRes = await request(app).post("/auth/login").send({
      email: "active@example.com",
      password: "WrongPassword",
    });
    expect(wrongPwdRes.status).toBe(401);
  });

  it("POST /auth/logout clears access_token cookie", async () => {
    const res = await request(app).post("/auth/logout");
    expect(res.status).toBe(200);
    const cookies = res.headers["set-cookie"] as unknown as string[];
    expect(cookies[0]).toContain("access_token=;");
  });

  it("GET /auth/me accepts both httpOnly cookie and Bearer header, rejects missing token", async () => {
    const unauth = await request(app).get("/auth/me");
    expect(unauth.status).toBe(401);

    const token = jwt.sign(
      { id: "507f1f77bcf86cd799439012", email: "teacher@example.com", role: "teacher" },
      process.env.JWT_SECRET!,
      { expiresIn: "1h" }
    );

    const mockUserDoc = {
      _id: "507f1f77bcf86cd799439012",
      name: "Teacher A",
      email: "teacher@example.com",
      role: "teacher",
      status: "active",
    };
    MockUser.findById.mockReturnValue({
      select: jest.fn().mockResolvedValue(mockUserDoc),
    });

    const cookieRes = await request(app)
      .get("/auth/me")
      .set("Cookie", [`access_token=${token}`]);
    expect(cookieRes.status).toBe(200);
    expect(cookieRes.body.email).toBe("teacher@example.com");

    const bearerRes = await request(app)
      .get("/auth/me")
      .set("Authorization", `Bearer ${token}`);
    expect(bearerRes.status).toBe(200);
    expect(bearerRes.body.email).toBe("teacher@example.com");
  });

  it("PATCH /auth/me updates current user name", async () => {
    const token = jwt.sign(
      { id: "507f1f77bcf86cd799439012", email: "teacher@example.com", role: "teacher" },
      process.env.JWT_SECRET!,
      { expiresIn: "1h" }
    );

    MockUser.findByIdAndUpdate.mockReturnValue({
      select: jest.fn().mockResolvedValue({
        _id: "507f1f77bcf86cd799439012",
        name: "Updated Name",
        email: "teacher@example.com",
        role: "teacher",
        status: "active",
      }),
    });

    const res = await request(app)
      .patch("/auth/me")
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "Updated Name" });

    expect(res.status).toBe(200);
    expect(res.body.name).toBe("Updated Name");
  });

  it("POST /auth/change-password verifies current password and hashes new password", async () => {
    const token = jwt.sign(
      { id: "507f1f77bcf86cd799439012", email: "teacher@example.com", role: "teacher" },
      process.env.JWT_SECRET!,
      { expiresIn: "1h" }
    );

    const oldHash = await bcrypt.hash("OldPass123", 10);
    const userDoc = {
      _id: "507f1f77bcf86cd799439012",
      password: oldHash,
      save: jest.fn().mockResolvedValue(undefined),
    };
    MockUser.findById.mockResolvedValue(userDoc);

    const badRes = await request(app)
      .post("/auth/change-password")
      .set("Authorization", `Bearer ${token}`)
      .send({ currentPassword: "Wrong", newPassword: "NewPass123" });
    expect(badRes.status).toBe(400);

    const okRes = await request(app)
      .post("/auth/change-password")
      .set("Authorization", `Bearer ${token}`)
      .send({ currentPassword: "OldPass123", newPassword: "NewPass123" });
    expect(okRes.status).toBe(200);
    expect(userDoc.save).toHaveBeenCalledTimes(1);
    expect(await bcrypt.compare("NewPass123", userDoc.password)).toBe(true);
  });
});
