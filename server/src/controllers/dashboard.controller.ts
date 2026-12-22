import { Response, NextFunction } from "express";
import Student from "../models/student.model";
import { Class } from "../models/class.model";
import Teacher from "../models/teacher.model";
import Grade from "../models/grade.model";
import Attendance, { AttendanceStatus } from "../models/attendance.model";
import { AuthenticatedRequest } from "../middlewares/auth.middleware";
import { summarizeAttendanceStatuses } from "../utils/academic";

export interface DashboardAlert {
  id: string;
  type: "absence_warning" | "class_capacity";
  severity: "error" | "warning";
  title: string;
  description: string;
  link: string;
}

export const getDashboardOverview = async (
  _req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const [
      totalStudents,
      activeStudents,
      totalTeachers,
      classes,
      grades,
      attendanceSessions,
    ] = await Promise.all([
      Student.countDocuments(),
      Student.countDocuments({ status: "active" }),
      Teacher.countDocuments(),
      Class.find().select("name code status students maxStudents"),
      Grade.find().select("finalGrade"),
      Attendance.find().select("classId records"),
    ]);

    const totalClasses = classes.length;
    const activeClasses = classes.filter((c) => c.status === "active").length;

    // Grade distribution (5 bands)
    const buckets = {
      excellent: 0, // >= 9
      good: 0, // 8 - 8.99
      aboveAverage: 0, // 7 - 7.99
      average: 0, // 5 - 6.99
      belowAverage: 0, // < 5
    };
    const scoredGrades: number[] = [];
    for (const g of grades) {
      if (typeof g.finalGrade !== "number") continue;
      scoredGrades.push(g.finalGrade);
      if (g.finalGrade >= 9) buckets.excellent++;
      else if (g.finalGrade >= 8) buckets.good++;
      else if (g.finalGrade >= 7) buckets.aboveAverage++;
      else if (g.finalGrade >= 5) buckets.average++;
      else buckets.belowAverage++;
    }

    const averageGrade =
      scoredGrades.length > 0
        ? Number(
            (
              scoredGrades.reduce((sum, v) => sum + v, 0) / scoredGrades.length
            ).toFixed(2)
          )
        : 0;

    const gradeDistribution = [
      { label: "Xuất sắc (≥9)", count: buckets.excellent },
      { label: "Giỏi (8–8.9)", count: buckets.good },
      { label: "Khá (7–7.9)", count: buckets.aboveAverage },
      { label: "Trung bình (5–6.9)", count: buckets.average },
      { label: "Yếu (<5)", count: buckets.belowAverage },
    ];

    // Attendance aggregation per class & per student
    const sessionsByClass = new Map<string, typeof attendanceSessions>();
    const allStatuses: AttendanceStatus[] = [];

    for (const session of attendanceSessions) {
      const cid = session.classId.toString();
      const list = sessionsByClass.get(cid) || [];
      list.push(session);
      sessionsByClass.set(cid, list);
      for (const rec of session.records) {
        allStatuses.push(rec.status);
      }
    }

    const overallAttendance = summarizeAttendanceStatuses(allStatuses);
    const alerts: DashboardAlert[] = [];

    const classAttendance = classes.map((cls) => {
      const cid = cls._id.toString();
      const clsSessions = sessionsByClass.get(cid) || [];
      const clsStatuses: AttendanceStatus[] = [];
      const byStudent = new Map<string, AttendanceStatus[]>();

      for (const session of clsSessions) {
        for (const rec of session.records) {
          clsStatuses.push(rec.status);
          const sid = rec.studentId.toString();
          const arr = byStudent.get(sid) || [];
          arr.push(rec.status);
          byStudent.set(sid, arr);
        }
      }

      const clsSummary = summarizeAttendanceStatuses(clsStatuses);

      // Absence warnings per class
      let warningStudents = 0;
      for (const statuses of byStudent.values()) {
        if (summarizeAttendanceStatuses(statuses).warning) {
          warningStudents++;
        }
      }
      if (warningStudents > 0) {
        alerts.push({
          id: `absence-${cid}`,
          type: "absence_warning",
          severity: "error",
          title: `Cảnh báo chuyên cần: ${cls.code}`,
          description: `${cls.name} có ${warningStudents} sinh viên vắng không phép ≥ 20%.`,
          link: `/classes/${cid}/attendance`,
        });
      }

      // Capacity warnings (>= 90% full for active classes)
      if (
        cls.status === "active" &&
        cls.maxStudents > 0 &&
        cls.students.length / cls.maxStudents >= 0.9
      ) {
        alerts.push({
          id: `capacity-${cid}`,
          type: "class_capacity",
          severity: "warning",
          title: `Sĩ số sắp đầy: ${cls.code}`,
          description: `${cls.name} đã đạt ${cls.students.length}/${cls.maxStudents} sinh viên.`,
          link: `/classes/${cid}/students`,
        });
      }

      return {
        classId: cid,
        code: cls.code,
        name: cls.name,
        attendanceRate: clsSummary.attendanceRate,
        totalSessions: clsSessions.length,
      };
    });

    res.json({
      kpis: {
        totalStudents,
        activeStudents,
        totalClasses,
        activeClasses,
        totalTeachers,
        overallAttendanceRate: overallAttendance.attendanceRate,
        averageGrade,
      },
      gradeDistribution,
      classAttendance,
      alerts,
    });
  } catch (error) {
    next(error);
  }
};
