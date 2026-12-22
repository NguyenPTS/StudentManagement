import { Request, Response, NextFunction } from "express";
import mongoose from "mongoose";
import { Class } from "../models/class.model";
import Student from "../models/student.model";
import Grade from "../models/grade.model";
import Attendance from "../models/attendance.model";
import { AuthenticatedRequest } from "../middlewares/auth.middleware";
import {
  buildPaginatedResponse,
  escapeRegex,
  parsePagination,
} from "../utils/pagination";
import {
  canManageClass,
  hasScheduleOverlap,
  summarizeAttendanceStatuses,
} from "../utils/academic";

const pickClassFields = (body: Record<string, any>) => {
  const allowed: Record<string, any> = {};
  const keys = [
    "name",
    "code",
    "description",
    "schedule",
    "maxStudents",
    "status",
    "academicYear",
    "semester",
    "subject",
  ] as const;
  for (const key of keys) {
    if (body[key] !== undefined) {
      allowed[key] = body[key];
    }
  }
  if (body.teacherId !== undefined) {
    allowed.teacher = body.teacherId;
  } else if (body.teacher !== undefined) {
    allowed.teacher = body.teacher;
  }
  return allowed;
};

export const getAll = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { status, academicYear, semester, subject, search } = req.query;
    const filter: Record<string, unknown> = {};
    if (typeof status === "string" && status) filter.status = status;
    if (typeof academicYear === "string" && academicYear) {
      filter.academicYear = academicYear;
    }
    if (semester !== undefined && semester !== "") {
      filter.semester = Number(semester);
    }
    if (typeof subject === "string" && subject.trim()) {
      filter.subject = { $regex: escapeRegex(subject.trim()), $options: "i" };
    }
    if (typeof search === "string" && search.trim()) {
      const safe = { $regex: escapeRegex(search.trim()), $options: "i" };
      filter.$or = [{ name: safe }, { code: safe }, { subject: safe }];
    }

    const pagination = parsePagination(req.query as Record<string, unknown>);
    const [classes, total] = await Promise.all([
      Class.find(filter)
        .populate("teacher", "name email")
        .populate("students", "name email mssv")
        .skip(pagination.skip)
        .limit(pagination.limit),
      Class.countDocuments(filter),
    ]);
    res.json(buildPaginatedResponse(classes, total, pagination));
  } catch (error) {
    next(error);
  }
};

export const getById = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const classData = await Class.findById(req.params.id)
      .populate("teacher", "name email")
      .populate("students", "name email mssv");
    if (!classData) {
      res.status(404).json({ message: "Class not found" });
      return;
    }
    res.json(classData);
  } catch (error) {
    next(error);
  }
};

export const getStudents = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const classData = await Class.findById(req.params.id).populate("students");
    if (!classData) {
      res.status(404).json({ message: "Class not found" });
      return;
    }
    res.json(classData.students);
  } catch (error) {
    next(error);
  }
};

export const getStats = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const classData = await Class.findById(req.params.id);
    if (!classData) {
      res.status(404).json({ message: "Class not found" });
      return;
    }

    const [grades, attendanceSessions] = await Promise.all([
      Grade.find({ classId: classData._id }),
      Attendance.find({ classId: classData._id }),
    ]);

    const gradedScores = grades
      .map((g) => g.finalGrade)
      .filter((score): score is number => typeof score === "number");
    const averageScore =
      gradedScores.length > 0
        ? Number(
            (
              gradedScores.reduce((sum, s) => sum + s, 0) / gradedScores.length
            ).toFixed(2)
          )
        : 0;

    const allStatuses = attendanceSessions.flatMap((session) =>
      session.records.map((r) => r.status)
    );
    const attendanceSummary = summarizeAttendanceStatuses(allStatuses);

    res.json({
      totalStudents: classData.students.length,
      totalSessions: attendanceSessions.length,
      averageScore,
      attendanceRate: attendanceSummary.attendanceRate,
    });
  } catch (error) {
    next(error);
  }
};

export const create = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const fields = pickClassFields(req.body);
    const newClass = new Class({
      ...fields,
      teacher: fields.teacher || req.user?.id,
      status: fields.status || "active",
    });
    await newClass.save();
    res.status(201).json(newClass);
  } catch (error) {
    next(error);
  }
};

export const update = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const fields = pickClassFields(req.body);
    const updatedClass = await Class.findByIdAndUpdate(req.params.id, fields, {
      new: true,
      runValidators: true,
    });
    if (!updatedClass) {
      res.status(404).json({ message: "Class not found" });
      return;
    }
    res.json(updatedClass);
  } catch (error) {
    next(error);
  }
};

export const remove = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const deletedClass = await Class.findByIdAndDelete(req.params.id);
    if (!deletedClass) {
      res.status(404).json({ message: "Class not found" });
      return;
    }
    res.json({ message: "Class deleted successfully" });
  } catch (error) {
    next(error);
  }
};

export const addStudent = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { studentId } = req.body;
    const classData = await Class.findById(req.params.id);

    if (!classData) {
      res.status(404).json({ message: "Class not found" });
      return;
    }

    if (!canManageClass(classData.teacher, req.user)) {
      res.status(403).json({
        message: "Chỉ quản trị viên hoặc giáo viên phụ trách lớp mới có quyền ghi danh",
      });
      return;
    }

    const studentExists = await Student.findById(studentId);
    if (!studentExists) {
      res.status(404).json({ message: "Student not found" });
      return;
    }

    if (
      classData.students.some(
        (id: mongoose.Types.ObjectId) => id.toString() === String(studentId)
      )
    ) {
      res.status(400).json({ message: "Sinh viên đã có trong lớp này" });
      return;
    }

    if (classData.students.length >= classData.maxStudents) {
      res.status(400).json({ message: "Lớp đã đủ sĩ số tối đa" });
      return;
    }

    // Check schedule conflicts with other active classes in the same term
    if (classData.schedule && classData.schedule.length > 0) {
      const otherClasses = await Class.find({
        _id: { $ne: classData._id },
        status: "active",
        academicYear: classData.academicYear,
        semester: classData.semester,
        students: studentId,
      });

      const conflictClass = otherClasses.find((other) =>
        hasScheduleOverlap(classData.schedule, other.schedule)
      );

      if (conflictClass) {
        res.status(409).json({
          message: `Trùng lịch học với lớp ${conflictClass.name} (${conflictClass.code})`,
          conflictClass: {
            id: conflictClass._id,
            name: conflictClass.name,
            code: conflictClass.code,
          },
        });
        return;
      }
    }

    classData.students.push(new mongoose.Types.ObjectId(studentId));
    await classData.save();

    res.json(classData);
  } catch (error) {
    next(error);
  }
};

export const removeStudent = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const studentId = req.params.studentId;
    const classData = await Class.findById(req.params.id);

    if (!classData) {
      res.status(404).json({ message: "Class not found" });
      return;
    }

    if (!canManageClass(classData.teacher, req.user)) {
      res.status(403).json({
        message: "Chỉ quản trị viên hoặc giáo viên phụ trách lớp mới có quyền gỡ sinh viên",
      });
      return;
    }

    classData.students = classData.students.filter(
      (id: mongoose.Types.ObjectId) => id.toString() !== studentId
    );
    await classData.save();

    res.json(classData);
  } catch (error) {
    next(error);
  }
};

const classController = {
  getAll,
  getById,
  getStudents,
  getStats,
  create,
  update,
  remove,
  addStudent,
  removeStudent,
};

export default classController;
