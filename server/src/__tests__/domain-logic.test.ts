process.env.JWT_SECRET = "test-jwt-secret";
process.env.NODE_ENV = "test";

import request from "supertest";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import app from "../app";
import { computeFinalGrade } from "../controllers/grade.controller";
import { escapeRegex, parsePagination, buildPaginatedResponse } from "../utils/pagination";
import Teacher from "../models/teacher.model";
import User from "../models/user.model";
import { Class } from "../models/class.model";
import Grade from "../models/grade.model";

const makeToken = (role: "admin" | "teacher") =>
  jwt.sign(
    { id: "507f1f77bcf86cd799439011", email: `${role}@example.com`, role },
    process.env.JWT_SECRET!,
    { expiresIn: "1h" }
  );

describe("Domain Logic & P1 Bug Fixes", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("computeFinalGrade calculates weighted average on 10-point scale", () => {
    const result = computeFinalGrade([
      { score: 8, maxScore: 10, weight: 0.4 },
      { score: 90, maxScore: 100, weight: 0.6 },
    ]);
    expect(result).toBe(8.6);
    expect(computeFinalGrade([])).toBeUndefined();
    expect(computeFinalGrade([{ score: 5, maxScore: 10, weight: 0 }])).toBeUndefined();
  });

  it("POST /grades computes and persists finalGrade on upsert", async () => {
    const studentId = new mongoose.Types.ObjectId();
    const classId = new mongoose.Types.ObjectId();
    const gradeId = new mongoose.Types.ObjectId();

    const mockClassDoc = {
      _id: classId,
      students: [studentId],
      grades: [] as mongoose.Types.ObjectId[],
      save: jest.fn().mockResolvedValue(undefined),
    };
    jest.spyOn(Class, "findById").mockResolvedValue(mockClassDoc as any);

    const upsertSpy = jest.spyOn(Grade, "findOneAndUpdate").mockImplementation(
      ((_filter: any, update: any) =>
        Promise.resolve({
          _id: gradeId,
          studentId,
          classId,
          ...update,
        })) as any
    );

    const res = await request(app)
      .post("/grades")
      .set("Authorization", `Bearer ${makeToken("teacher")}`)
      .send({
        studentId: studentId.toString(),
        classId: classId.toString(),
        assignments: [
          { name: "Midterm", score: 8, maxScore: 10, weight: 0.4 },
          { name: "Final", score: 9, maxScore: 10, weight: 0.6 },
        ],
      });

    expect(res.status).toBe(200);
    expect(upsertSpy).toHaveBeenCalledWith(
      { studentId: studentId.toString(), classId: classId.toString() },
      expect.objectContaining({ finalGrade: 8.6 }),
      expect.any(Object)
    );
    expect(res.body.finalGrade).toBe(8.6);
  });

  it("DELETE /classes/:id/students/:studentId removes student from class", async () => {
    const classId = new mongoose.Types.ObjectId();
    const s1 = new mongoose.Types.ObjectId();
    const s2 = new mongoose.Types.ObjectId();

    const mockClass = {
      _id: classId,
      teacher: new mongoose.Types.ObjectId("507f1f77bcf86cd799439011"),
      students: [s1, s2],
      save: jest.fn().mockResolvedValue(undefined),
    };
    jest.spyOn(Class, "findById").mockResolvedValue(mockClass as any);

    const res = await request(app)
      .delete(`/classes/${classId.toString()}/students/${s1.toString()}`)
      .set("Authorization", `Bearer ${makeToken("teacher")}`);

    expect(res.status).toBe(200);
    expect(mockClass.students).toHaveLength(1);
    expect(mockClass.students[0].toString()).toBe(s2.toString());
    expect(mockClass.save).toHaveBeenCalledTimes(1);
  });

  it("Teacher.addRating and calculateAverageRating do not double-divide", () => {
    const teacher = new Teacher({
      user: new mongoose.Types.ObjectId(),
      specialization: ["Math"],
      qualifications: ["MSc"],
      experience: 5,
      subjects: ["Algebra"],
    });

    teacher.addRating(4);
    teacher.addRating(5);

    expect(teacher.totalRatings).toBe(2);
    expect(teacher.rating).toBe(4.5);
    expect(teacher.calculateAverageRating()).toBe(4.5);
  });

  it("POST /teachers hashes user password before saving", async () => {
    const mockSession = {
      startTransaction: jest.fn(),
      commitTransaction: jest.fn().mockResolvedValue(undefined),
      abortTransaction: jest.fn().mockResolvedValue(undefined),
      endSession: jest.fn(),
    };
    jest.spyOn(mongoose, "startSession").mockResolvedValue(mockSession as any);

    let capturedPassword = "";
    jest.spyOn(User.prototype, "save").mockImplementation(function (this: any) {
      capturedPassword = this.password;
      return Promise.resolve(this);
    });
    jest.spyOn(Teacher.prototype, "save").mockImplementation(function (this: any) {
      return Promise.resolve(this);
    });
    jest.spyOn(Teacher, "findById").mockReturnValue({
      populate: jest.fn().mockReturnValue({
        populate: jest.fn().mockResolvedValue({
          _id: new mongoose.Types.ObjectId(),
          user: { name: "Prof A", email: "profa@example.com" },
          specialization: ["CS"],
        }),
      }),
    } as any);

    const res = await request(app)
      .post("/teachers")
      .set("Authorization", `Bearer ${makeToken("admin")}`)
      .send({
        user: {
          name: "Prof A",
          email: "profa@example.com",
          password: "PlainPassword123",
        },
        specialization: ["CS"],
        qualifications: ["PhD"],
        experience: 4,
        subjects: ["Algorithms"],
      });

    expect(res.status).toBe(201);
    expect(capturedPassword).not.toBe("PlainPassword123");
    expect(await bcrypt.compare("PlainPassword123", capturedPassword)).toBe(true);
  });

  it("pagination & escapeRegex helpers enforce safe bounds", () => {
    expect(escapeRegex("a+b*(c)?[0]")).toBe("a\\+b\\*\\(c\\)\\?\\[0\\]");
    expect(parsePagination({ page: "-2", limit: "999" })).toEqual({
      page: 1,
      limit: 100,
      skip: 0,
    });
    expect(buildPaginatedResponse(["x"], 25, { page: 2, limit: 10 })).toEqual({
      data: ["x"],
      pagination: { total: 25, page: 2, limit: 10, pages: 3 },
    });
  });
});
