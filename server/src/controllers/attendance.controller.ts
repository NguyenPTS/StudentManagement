import { Response, NextFunction } from "express";
import Attendance, { AttendanceStatus } from "../models/attendance.model";
import { Class } from "../models/class.model";
import { AuthenticatedRequest } from "../middlewares/auth.middleware";
import {
  canManageClass,
  summarizeAttendanceStatuses,
} from "../utils/academic";

export const getClassAttendance = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { classId } = req.params;
    const { date } = req.query;

    const classDoc = await Class.findById(classId);
    if (!classDoc) {
      res.status(404).json({ message: "Class not found" });
      return;
    }

    const filter: Record<string, unknown> = { classId };
    if (typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
      filter.date = date;
    }

    const sessions = await Attendance.find(filter)
      .populate("markedBy", "name email")
      .populate("records.studentId", "name mssv email")
      .sort({ date: -1 });

    res.json({ data: sessions });
  } catch (error) {
    next(error);
  }
};

export const upsertClassAttendance = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { classId } = req.params;
    const { date, records } = req.body as {
      date: string;
      records: { studentId: string; status: AttendanceStatus; note?: string }[];
    };

    const classDoc = await Class.findById(classId);
    if (!classDoc) {
      res.status(404).json({ message: "Class not found" });
      return;
    }

    if (!canManageClass(classDoc.teacher, req.user)) {
      res.status(403).json({
        message:
          "Chỉ quản trị viên hoặc giáo viên phụ trách lớp mới được điểm danh",
      });
      return;
    }

    const enrolledSet = new Set(classDoc.students.map((id) => id.toString()));
    const invalidStudent = records.find((r) => !enrolledSet.has(r.studentId));
    if (invalidStudent) {
      res.status(400).json({
        message: "Có sinh viên không thuộc danh sách ghi danh của lớp",
      });
      return;
    }

    const session = await Attendance.findOneAndUpdate(
      { classId, date },
      {
        classId,
        date,
        markedBy: req.user!.id,
        records,
      },
      { new: true, upsert: true, runValidators: true }
    )
      .populate("markedBy", "name email")
      .populate("records.studentId", "name mssv email");

    res.status(200).json(session);
  } catch (error) {
    next(error);
  }
};

export const getClassAttendanceSummary = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { classId } = req.params;

    const classDoc = await Class.findById(classId).populate(
      "students",
      "name mssv email"
    );
    if (!classDoc) {
      res.status(404).json({ message: "Class not found" });
      return;
    }

    const sessions = await Attendance.find({ classId });
    const statusesByStudent = new Map<string, AttendanceStatus[]>();

    for (const session of sessions) {
      for (const rec of session.records) {
        const sid = rec.studentId.toString();
        const existing = statusesByStudent.get(sid) || [];
        existing.push(rec.status);
        statusesByStudent.set(sid, existing);
      }
    }

    const students = (classDoc.students as any[]).map((student) => {
      const sid = student._id.toString();
      const summary = summarizeAttendanceStatuses(
        statusesByStudent.get(sid) || []
      );
      return {
        studentId: sid,
        mssv: student.mssv,
        name: student.name,
        email: student.email,
        ...summary,
      };
    });

    const allStatuses = sessions.flatMap((s) => s.records.map((r) => r.status));
    const overall = summarizeAttendanceStatuses(allStatuses);

    res.json({
      classId,
      totalSessions: sessions.length,
      overallAttendanceRate: overall.attendanceRate,
      warningCount: students.filter((s) => s.warning).length,
      students,
    });
  } catch (error) {
    next(error);
  }
};
