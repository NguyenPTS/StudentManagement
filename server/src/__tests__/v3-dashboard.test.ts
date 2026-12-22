process.env.JWT_SECRET = "test-jwt-secret";
process.env.NODE_ENV = "test";

import request from "supertest";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import app from "../app";
import Student from "../models/student.model";
import { Class } from "../models/class.model";
import Teacher from "../models/teacher.model";
import Grade from "../models/grade.model";
import Attendance from "../models/attendance.model";

const makeToken = (role: "admin" | "teacher" | "student") =>
  jwt.sign(
    {
      id: new mongoose.Types.ObjectId().toString(),
      email: `${role}@example.com`,
      role,
    },
    process.env.JWT_SECRET!,
    { expiresIn: "1h" }
  );

describe("V3 — GET /dashboard/overview", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("blocks student role with 403", async () => {
    const res = await request(app)
      .get("/dashboard/overview")
      .set("Authorization", `Bearer ${makeToken("student")}`);
    expect(res.status).toBe(403);
  });

  it("returns aggregated KPIs, 5-band grade distribution, class attendance, and alerts", async () => {
    const class1Id = new mongoose.Types.ObjectId();
    const class2Id = new mongoose.Types.ObjectId();
    const s1 = new mongoose.Types.ObjectId();
    const s2 = new mongoose.Types.ObjectId();

    jest
      .spyOn(Student, "countDocuments")
      .mockResolvedValueOnce(25)
      .mockResolvedValueOnce(22);
    jest.spyOn(Teacher, "countDocuments").mockResolvedValue(4);

    jest.spyOn(Class, "find").mockReturnValue({
      select: jest.fn().mockResolvedValue([
        {
          _id: class1Id,
          name: "Math 101",
          code: "MATH101",
          status: "active",
          students: new Array(28).fill(s1),
          maxStudents: 30, // 93.3% >= 90% => capacity warning
        },
        {
          _id: class2Id,
          name: "Physics 101",
          code: "PHYS101",
          status: "inactive",
          students: [s2],
          maxStudents: 30,
        },
      ]),
    } as any);

    jest.spyOn(Grade, "find").mockReturnValue({
      select: jest
        .fn()
        .mockResolvedValue([
          { finalGrade: 9.5 },
          { finalGrade: 8.2 },
          { finalGrade: 4.5 },
        ]),
    } as any);

    jest.spyOn(Attendance, "find").mockReturnValue({
      select: jest.fn().mockResolvedValue([
        {
          classId: class1Id,
          records: [
            { studentId: s1, status: "present" },
            { studentId: s2, status: "absent" },
          ],
        },
        {
          classId: class1Id,
          records: [
            { studentId: s1, status: "present" },
            { studentId: s2, status: "present" },
          ],
        },
      ]),
    } as any);

    const res = await request(app)
      .get("/dashboard/overview")
      .set("Authorization", `Bearer ${makeToken("admin")}`);

    expect(res.status).toBe(200);
    expect(res.body.kpis.totalStudents).toBe(25);
    expect(res.body.kpis.activeStudents).toBe(22);
    expect(res.body.kpis.totalClasses).toBe(2);
    expect(res.body.kpis.activeClasses).toBe(1);
    expect(res.body.kpis.totalTeachers).toBe(4);
    expect(res.body.kpis.overallAttendanceRate).toBe(75);
    expect(res.body.kpis.averageGrade).toBe(7.4);

    expect(res.body.gradeDistribution).toHaveLength(5);
    expect(res.body.gradeDistribution[0].count).toBe(1); // >=9
    expect(res.body.gradeDistribution[1].count).toBe(1); // 8-8.9
    expect(res.body.gradeDistribution[4].count).toBe(1); // <5

    const alertTypes = res.body.alerts.map((a: any) => a.type);
    expect(alertTypes).toContain("absence_warning");
    expect(alertTypes).toContain("class_capacity");
  });
});
