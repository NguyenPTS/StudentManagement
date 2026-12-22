process.env.JWT_SECRET = "test-jwt-secret";
process.env.NODE_ENV = "test";

import request from "supertest";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import app from "../app";
import User from "../models/user.model";
import Student from "../models/student.model";
import { Class } from "../models/class.model";
import Grade from "../models/grade.model";
import Attendance from "../models/attendance.model";
import {
  hasScheduleOverlap,
  summarizeAttendanceStatuses,
} from "../utils/academic";

const makeToken = (role: "admin" | "teacher" | "student", id?: string) =>
  jwt.sign(
    {
      id: id || new mongoose.Types.ObjectId().toString(),
      email: `${role}@example.com`,
      role,
    },
    process.env.JWT_SECRET!,
    { expiresIn: "1h" }
  );

describe("V2 — Enrollment, Attendance & Student Portal", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("pure helpers detect schedule overlap and >= 20% absence warning accurately", () => {
    expect(
      hasScheduleOverlap(
        [{ dayOfWeek: 1, startTime: "09:00", endTime: "10:30" }],
        [{ dayOfWeek: 1, startTime: "10:00", endTime: "11:30" }]
      )
    ).toBe(true);

    // Touching edges (10:30 end vs 10:30 start) do NOT overlap
    expect(
      hasScheduleOverlap(
        [{ dayOfWeek: 1, startTime: "09:00", endTime: "10:30" }],
        [{ dayOfWeek: 1, startTime: "10:30", endTime: "12:00" }]
      )
    ).toBe(false);

    // Different days do NOT overlap
    expect(
      hasScheduleOverlap(
        [{ dayOfWeek: 1, startTime: "09:00", endTime: "10:30" }],
        [{ dayOfWeek: 2, startTime: "09:00", endTime: "10:30" }]
      )
    ).toBe(false);

    // 1 absent out of 5 sessions = 20% => warning: true
    expect(
      summarizeAttendanceStatuses([
        "present",
        "present",
        "late",
        "excused",
        "absent",
      ])
    ).toEqual({
      totalSessions: 5,
      present: 2,
      late: 1,
      absent: 1,
      excused: 1,
      attendanceRate: 60,
      absentRate: 20,
      warning: true,
    });

    // 1 absent out of 6 sessions = 16.67% => warning: false
    expect(
      summarizeAttendanceStatuses([
        "present",
        "present",
        "present",
        "present",
        "present",
        "absent",
      ]).warning
    ).toBe(false);
  });

  it("POST /students/:id/account provisions hashed student user and blocks duplicate", async () => {
    const studentId = new mongoose.Types.ObjectId();
    const mockStudent: any = {
      _id: studentId,
      name: "Student One",
      email: "s1@example.com",
      user: undefined,
      save: jest.fn().mockResolvedValue(undefined),
    };
    jest.spyOn(Student, "findById").mockResolvedValue(mockStudent);
    jest.spyOn(User, "findOne").mockResolvedValue(null);

    let savedPassword = "";
    let savedRole = "";
    jest.spyOn(User.prototype, "save").mockImplementation(function (this: any) {
      savedPassword = this.password;
      savedRole = this.role;
      return Promise.resolve(this);
    });

    const res = await request(app)
      .post(`/students/${studentId.toString()}/account`)
      .set("Authorization", `Bearer ${makeToken("admin")}`)
      .send({ password: "StudentPass123" });

    expect(res.status).toBe(201);
    expect(savedRole).toBe("student");
    expect(await bcrypt.compare("StudentPass123", savedPassword)).toBe(true);
    expect(mockStudent.user).toBeDefined();
    expect(mockStudent.save).toHaveBeenCalledTimes(1);

    // Second attempt should return 409
    const dupRes = await request(app)
      .post(`/students/${studentId.toString()}/account`)
      .set("Authorization", `Bearer ${makeToken("admin")}`)
      .send({ password: "StudentPass123" });
    expect(dupRes.status).toBe(409);
  });

  it("POST /classes/:id/students enforces teacher ownership (403) and blocks schedule conflicts (409)", async () => {
    const classId = new mongoose.Types.ObjectId();
    const ownerTeacherId = new mongoose.Types.ObjectId();
    const otherTeacherId = new mongoose.Types.ObjectId();
    const studentId = new mongoose.Types.ObjectId();

    const targetClass: any = {
      _id: classId,
      name: "Algorithms",
      code: "CS201",
      teacher: ownerTeacherId,
      students: [],
      maxStudents: 30,
      academicYear: "2025-2026",
      semester: 1,
      schedule: [{ dayOfWeek: 1, startTime: "09:00", endTime: "10:30" }],
      save: jest.fn().mockResolvedValue(undefined),
    };

    jest.spyOn(Class, "findById").mockResolvedValue(targetClass);
    jest.spyOn(Student, "findById").mockResolvedValue({ _id: studentId } as any);

    // Other teacher => 403
    const forbidden = await request(app)
      .post(`/classes/${classId.toString()}/students`)
      .set("Authorization", `Bearer ${makeToken("teacher", otherTeacherId.toString())}`)
      .send({ studentId: studentId.toString() });
    expect(forbidden.status).toBe(403);

    // Owner teacher with conflicting active class => 409
    jest.spyOn(Class, "find").mockResolvedValue([
      {
        _id: new mongoose.Types.ObjectId(),
        name: "Calculus",
        code: "MATH101",
        schedule: [{ dayOfWeek: 1, startTime: "10:00", endTime: "11:30" }],
      },
    ] as any);

    const conflict = await request(app)
      .post(`/classes/${classId.toString()}/students`)
      .set("Authorization", `Bearer ${makeToken("teacher", ownerTeacherId.toString())}`)
      .send({ studentId: studentId.toString() });
    expect(conflict.status).toBe(409);
    expect(conflict.body.message).toContain("MATH101");

    // No conflict => 200 and saved
    jest.spyOn(Class, "find").mockResolvedValue([]);
    const ok = await request(app)
      .post(`/classes/${classId.toString()}/students`)
      .set("Authorization", `Bearer ${makeToken("teacher", ownerTeacherId.toString())}`)
      .send({ studentId: studentId.toString() });
    expect(ok.status).toBe(200);
    expect(targetClass.students).toHaveLength(1);
  });

  it("POST /attendance/class/:classId enforces ownership (403), enrolled check (400), and upserts cleanly", async () => {
    const classId = new mongoose.Types.ObjectId();
    const ownerTeacherId = new mongoose.Types.ObjectId();
    const otherTeacherId = new mongoose.Types.ObjectId();
    const enrolledStudentId = new mongoose.Types.ObjectId();
    const outsiderId = new mongoose.Types.ObjectId();

    jest.spyOn(Class, "findById").mockResolvedValue({
      _id: classId,
      teacher: ownerTeacherId,
      students: [enrolledStudentId],
    } as any);

    // Non-owner teacher => 403
    const forbidden = await request(app)
      .post(`/attendance/class/${classId.toString()}`)
      .set("Authorization", `Bearer ${makeToken("teacher", otherTeacherId.toString())}`)
      .send({
        date: "2026-12-22",
        records: [{ studentId: enrolledStudentId.toString(), status: "present" }],
      });
    expect(forbidden.status).toBe(403);

    // Non-enrolled student => 400
    const badStudent = await request(app)
      .post(`/attendance/class/${classId.toString()}`)
      .set("Authorization", `Bearer ${makeToken("teacher", ownerTeacherId.toString())}`)
      .send({
        date: "2026-12-22",
        records: [{ studentId: outsiderId.toString(), status: "present" }],
      });
    expect(badStudent.status).toBe(400);

    // Valid upsert => 200
    jest.spyOn(Attendance, "findOneAndUpdate").mockReturnValue({
      populate: jest.fn().mockReturnValue({
        populate: jest.fn().mockResolvedValue({
          classId,
          date: "2026-12-22",
          records: [{ studentId: enrolledStudentId, status: "present" }],
        }),
      }),
    } as any);

    const ok = await request(app)
      .post(`/attendance/class/${classId.toString()}`)
      .set("Authorization", `Bearer ${makeToken("teacher", ownerTeacherId.toString())}`)
      .send({
        date: "2026-12-22",
        records: [{ studentId: enrolledStudentId.toString(), status: "present" }],
      });
    expect(ok.status).toBe(200);
  });

  it("RBAC isolates student role from staff APIs (403) and resolves /student-portal strictly by req.user.id", async () => {
    const userId = new mongoose.Types.ObjectId();
    const studentId = new mongoose.Types.ObjectId();
    const classId = new mongoose.Types.ObjectId();
    const studentToken = makeToken("student", userId.toString());

    // Student blocked on all management endpoints
    const blockedUrls = [
      "/users",
      "/students",
      "/classes",
      "/teachers",
      `/grades/class/${classId.toString()}`,
      `/attendance/class/${classId.toString()}`,
    ];
    for (const url of blockedUrls) {
      const res = await request(app)
        .get(url)
        .set("Authorization", `Bearer ${studentToken}`);
      expect(res.status).toBe(403);
    }

    // Teacher blocked on student portal
    const teacherPortalRes = await request(app)
      .get("/student-portal/summary")
      .set("Authorization", `Bearer ${makeToken("teacher")}`);
    expect(teacherPortalRes.status).toBe(403);

    // Student portal resolves strictly from req.user.id
    const findStudentSpy = jest.spyOn(Student, "findOne").mockResolvedValue({
      _id: studentId,
      user: userId,
      mssv: "20210001",
      name: "Student One",
      email: "student1@example.com",
      class: "K66-A",
      status: "active",
    } as any);

    jest.spyOn(Class, "find").mockReturnValue({
      populate: jest.fn().mockResolvedValue([
        { _id: classId, name: "Math 101", code: "MATH101" },
      ]),
    } as any);
    jest.spyOn(Grade, "find").mockResolvedValue([{ finalGrade: 8.5 }] as any);
    jest.spyOn(Attendance, "find").mockResolvedValue([
      { classId, date: "2026-12-01", records: [{ studentId, status: "present" }] },
      { classId, date: "2026-12-08", records: [{ studentId, status: "absent" }] },
    ] as any);

    const summaryRes = await request(app)
      .get("/student-portal/summary")
      .set("Authorization", `Bearer ${studentToken}`);

    expect(summaryRes.status).toBe(200);
    expect(findStudentSpy).toHaveBeenCalledWith({ user: userId.toString() });
    expect(summaryRes.body.gpa).toBe(8.5);
    expect(summaryRes.body.overallAttendanceRate).toBe(50);
    expect(summaryRes.body.warningClasses).toHaveLength(1);
    expect(summaryRes.body.warningClasses[0].code).toBe("MATH101");
  });
});
