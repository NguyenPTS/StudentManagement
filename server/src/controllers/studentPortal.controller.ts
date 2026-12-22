import { Response, NextFunction } from "express";
import Student from "../models/student.model";
import { Class } from "../models/class.model";
import Grade from "../models/grade.model";
import Attendance, { AttendanceStatus } from "../models/attendance.model";
import { AuthenticatedRequest } from "../middlewares/auth.middleware";
import { summarizeAttendanceStatuses, timeToMinutes } from "../utils/academic";

const resolveStudent = async (req: AuthenticatedRequest, res: Response) => {
  const student = await Student.findOne({ user: req.user?.id });
  if (!student) {
    res.status(404).json({
      message: "Tài khoản chưa được liên kết với hồ sơ sinh viên",
    });
    return null;
  }
  return student;
};

export const getPortalSummary = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const student = await resolveStudent(req, res);
    if (!student) return;

    const [classes, grades, attendanceSessions] = await Promise.all([
      Class.find({ students: student._id, status: "active" }).populate(
        "teacher",
        "name email"
      ),
      Grade.find({ studentId: student._id }),
      Attendance.find({ "records.studentId": student._id }),
    ]);

    const scoredGrades = grades
      .map((g) => g.finalGrade)
      .filter((score): score is number => typeof score === "number");
    const gpa =
      scoredGrades.length > 0
        ? Number(
            (
              scoredGrades.reduce((sum, s) => sum + s, 0) / scoredGrades.length
            ).toFixed(2)
          )
        : 0;

    const statusesByClass = new Map<string, AttendanceStatus[]>();
    const allStatuses: AttendanceStatus[] = [];

    for (const session of attendanceSessions) {
      const rec = session.records.find(
        (r) => r.studentId.toString() === student._id.toString()
      );
      if (!rec) continue;
      allStatuses.push(rec.status);
      const cid = session.classId.toString();
      const arr = statusesByClass.get(cid) || [];
      arr.push(rec.status);
      statusesByClass.set(cid, arr);
    }

    const overallAttendance = summarizeAttendanceStatuses(allStatuses);
    const warningClasses = classes
      .map((cls) => {
        const summary = summarizeAttendanceStatuses(
          statusesByClass.get(cls._id.toString()) || []
        );
        return {
          classId: cls._id,
          name: cls.name,
          code: cls.code,
          absentRate: summary.absentRate,
          attendanceRate: summary.attendanceRate,
          warning: summary.warning,
        };
      })
      .filter((c) => c.warning);

    res.json({
      student: {
        id: student._id,
        mssv: student.mssv,
        name: student.name,
        email: student.email,
        class: student.class,
        status: student.status,
      },
      totalClasses: classes.length,
      gpa,
      overallAttendanceRate: overallAttendance.attendanceRate,
      totalAttendanceSessions: overallAttendance.totalSessions,
      warningClasses,
    });
  } catch (error) {
    next(error);
  }
};

export const getPortalSchedule = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const student = await resolveStudent(req, res);
    if (!student) return;

    const classes = await Class.find({
      students: student._id,
      status: "active",
    }).populate("teacher", "name email");

    const weeklySchedule = classes
      .flatMap((cls) =>
        (cls.schedule || []).map((slot) => ({
          classId: cls._id,
          className: cls.name,
          classCode: cls.code,
          subject: cls.subject,
          teacherName: (cls.teacher as any)?.name || "",
          dayOfWeek: slot.dayOfWeek,
          startTime: slot.startTime,
          endTime: slot.endTime,
        }))
      )
      .sort((a, b) => {
        if (a.dayOfWeek !== b.dayOfWeek) return a.dayOfWeek - b.dayOfWeek;
        return timeToMinutes(a.startTime) - timeToMinutes(b.startTime);
      });

    res.json({
      classes: classes.map((cls) => ({
        id: cls._id,
        name: cls.name,
        code: cls.code,
        subject: cls.subject,
        academicYear: cls.academicYear,
        semester: cls.semester,
        teacher: cls.teacher,
        schedule: cls.schedule,
      })),
      weeklySchedule,
    });
  } catch (error) {
    next(error);
  }
};

export const getPortalGrades = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const student = await resolveStudent(req, res);
    if (!student) return;

    const grades = await Grade.find({ studentId: student._id }).populate(
      "classId",
      "name code subject academicYear semester"
    );

    const scoredGrades = grades
      .map((g) => g.finalGrade)
      .filter((score): score is number => typeof score === "number");
    const gpa =
      scoredGrades.length > 0
        ? Number(
            (
              scoredGrades.reduce((sum, s) => sum + s, 0) / scoredGrades.length
            ).toFixed(2)
          )
        : 0;

    res.json({
      gpa,
      grades,
    });
  } catch (error) {
    next(error);
  }
};

export const getPortalAttendance = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const student = await resolveStudent(req, res);
    if (!student) return;

    const [classes, sessions] = await Promise.all([
      Class.find({ students: student._id }),
      Attendance.find({ "records.studentId": student._id }).sort({ date: -1 }),
    ]);

    const classMap = new Map(
      classes.map((cls) => [cls._id.toString(), cls])
    );

    const grouped = new Map<
      string,
      {
        statuses: AttendanceStatus[];
        sessions: { date: string; status: AttendanceStatus; note?: string }[];
      }
    >();

    for (const cls of classes) {
      grouped.set(cls._id.toString(), { statuses: [], sessions: [] });
    }

    const allStatuses: AttendanceStatus[] = [];
    for (const session of sessions) {
      const rec = session.records.find(
        (r) => r.studentId.toString() === student._id.toString()
      );
      if (!rec) continue;
      allStatuses.push(rec.status);
      const cid = session.classId.toString();
      const entry = grouped.get(cid) || { statuses: [], sessions: [] };
      entry.statuses.push(rec.status);
      entry.sessions.push({
        date: session.date,
        status: rec.status,
        note: rec.note,
      });
      grouped.set(cid, entry);
    }

    const overall = summarizeAttendanceStatuses(allStatuses);
    const classAttendance = Array.from(grouped.entries()).map(([cid, data]) => {
      const cls = classMap.get(cid);
      return {
        classId: cid,
        className: cls?.name || "Lớp học",
        classCode: cls?.code || "",
        subject: cls?.subject || "",
        summary: summarizeAttendanceStatuses(data.statuses),
        sessions: data.sessions,
      };
    });

    res.json({
      overallAttendanceRate: overall.attendanceRate,
      classes: classAttendance,
    });
  } catch (error) {
    next(error);
  }
};
