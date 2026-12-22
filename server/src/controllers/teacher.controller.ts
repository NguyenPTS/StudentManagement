import { Request, Response, NextFunction } from "express";
import bcrypt from "bcryptjs";
import mongoose, { Types } from "mongoose";
import Teacher from "../models/teacher.model";
import User from "../models/user.model";
import {
  buildPaginatedResponse,
  escapeRegex,
  parsePagination,
} from "../utils/pagination";

const pickTeacherUpdateFields = (body: Record<string, unknown>) => {
  const allowed: Record<string, unknown> = {};
  const keys = [
    "specialization",
    "qualifications",
    "experience",
    "subjects",
    "bio",
    "avatar",
    "contactNumber",
    "address",
    "status",
    "documents",
    "schedule",
    "achievements",
  ] as const;
  for (const key of keys) {
    if (body[key] !== undefined) {
      allowed[key] = body[key];
    }
  }
  return allowed;
};

const ALLOWED_SORT_FIELDS = new Set([
  "createdAt",
  "experience",
  "rating",
  "status",
]);

export const getAllTeachers = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const {
      status,
      subject,
      specialization,
      search,
      sortBy = "createdAt",
      order = "desc",
    } = req.query;

    const query: Record<string, unknown> = {};
    if (typeof status === "string" && status) query.status = status;
    if (typeof subject === "string" && subject) query.subjects = subject;
    if (typeof specialization === "string" && specialization) {
      query.specialization = specialization;
    }

    if (typeof search === "string" && search.trim()) {
      const safeRegex = { $regex: escapeRegex(search.trim()), $options: "i" };
      const matchedUsers = await User.find({
        $or: [{ name: safeRegex }, { email: safeRegex }],
      }).select("_id");
      const matchedUserIds = matchedUsers.map((u) => u._id);

      query.$or = [
        { user: { $in: matchedUserIds } },
        { subjects: safeRegex },
        { specialization: safeRegex },
      ];
    }

    const pagination = parsePagination(req.query as Record<string, unknown>);
    const sortField =
      typeof sortBy === "string" && ALLOWED_SORT_FIELDS.has(sortBy)
        ? sortBy
        : "createdAt";

    const [teachers, total] = await Promise.all([
      Teacher.find(query)
        .populate("user", "name email")
        .populate("classes", "name code")
        .sort({ [sortField]: order === "asc" ? 1 : -1 })
        .skip(pagination.skip)
        .limit(pagination.limit),
      Teacher.countDocuments(query),
    ]);

    res.json(buildPaginatedResponse(teachers, total, pagination));
  } catch (error) {
    next(error);
  }
};

export const getTeacherById = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    if (!Types.ObjectId.isValid(id)) {
      res.status(400).json({ message: "Invalid teacher ID" });
      return;
    }

    const teacher = await Teacher.findById(id)
      .populate("user", "name email")
      .populate("classes", "name code");
    if (!teacher) {
      res.status(404).json({ message: "Teacher not found" });
      return;
    }

    res.status(200).json(teacher);
  } catch (error) {
    next(error);
  }
};

export const createTeacher = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { user: userData, ...rawTeacherData } = req.body;

    if (!userData?.password || typeof userData.password !== "string") {
      await session.abortTransaction();
      res.status(400).json({ message: "Mật khẩu là bắt buộc" });
      return;
    }

    const hashedPassword = await bcrypt.hash(userData.password, 10);

    const user = new User({
      name: userData.name,
      email: userData.email,
      password: hashedPassword,
      role: "teacher",
      status: "active",
    });
    await user.save({ session });

    const teacher = new Teacher({
      ...pickTeacherUpdateFields(rawTeacherData),
      user: user._id,
    });
    await teacher.save({ session });

    await session.commitTransaction();

    const populatedTeacher = await Teacher.findById(teacher._id)
      .populate("user", "name email")
      .populate("classes", "name code");

    res.status(201).json(populatedTeacher);
  } catch (error) {
    await session.abortTransaction();
    next(error);
  } finally {
    session.endSession();
  }
};

export const updateTeacher = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    if (!Types.ObjectId.isValid(id)) {
      res.status(400).json({ message: "Invalid teacher ID" });
      return;
    }

    const updateData = pickTeacherUpdateFields(req.body);
    const teacher = await Teacher.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    })
      .populate("user", "name email")
      .populate("classes", "name code");

    if (!teacher) {
      res.status(404).json({ message: "Teacher not found" });
      return;
    }

    res.status(200).json(teacher);
  } catch (error) {
    next(error);
  }
};

export const deleteTeacher = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    if (!Types.ObjectId.isValid(id)) {
      res.status(400).json({ message: "Invalid teacher ID" });
      return;
    }

    const teacher = await Teacher.findByIdAndDelete(id);
    if (!teacher) {
      res.status(404).json({ message: "Teacher not found" });
      return;
    }

    res.status(200).json({ message: "Teacher deleted successfully" });
  } catch (error) {
    next(error);
  }
};

export const getTeacherClasses = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    if (!Types.ObjectId.isValid(id)) {
      res.status(400).json({ message: "Invalid teacher ID" });
      return;
    }

    const teacher = await Teacher.findById(id).populate("classes");
    if (!teacher) {
      res.status(404).json({ message: "Teacher not found" });
      return;
    }

    res.status(200).json(teacher.classes);
  } catch (error) {
    next(error);
  }
};

export const updateTeacherStatus = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!Types.ObjectId.isValid(id)) {
      res.status(400).json({ message: "Invalid teacher ID" });
      return;
    }

    const teacher = await Teacher.findByIdAndUpdate(
      id,
      { status },
      { new: true, runValidators: true }
    );

    if (!teacher) {
      res.status(404).json({ message: "Teacher not found" });
      return;
    }

    res.status(200).json(teacher);
  } catch (error) {
    next(error);
  }
};

export const addTeacherClass = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    const { classId } = req.body;

    if (!Types.ObjectId.isValid(id) || !Types.ObjectId.isValid(classId)) {
      res.status(400).json({ message: "Invalid ID format" });
      return;
    }

    const teacher = await Teacher.findByIdAndUpdate(
      id,
      { $addToSet: { classes: classId } },
      { new: true }
    ).populate("classes");

    if (!teacher) {
      res.status(404).json({ message: "Teacher not found" });
      return;
    }

    res.status(200).json(teacher);
  } catch (error) {
    next(error);
  }
};

export const removeTeacherClass = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id, classId } = req.params;

    if (!Types.ObjectId.isValid(id) || !Types.ObjectId.isValid(classId)) {
      res.status(400).json({ message: "Invalid ID format" });
      return;
    }

    const teacher = await Teacher.findByIdAndUpdate(
      id,
      { $pull: { classes: classId } },
      { new: true }
    ).populate("classes");

    if (!teacher) {
      res.status(404).json({ message: "Teacher not found" });
      return;
    }

    res.status(200).json(teacher);
  } catch (error) {
    next(error);
  }
};

export const addTeacherRating = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    const { rating } = req.body;

    if (!Types.ObjectId.isValid(id)) {
      res.status(400).json({ message: "Invalid teacher ID" });
      return;
    }

    if (typeof rating !== "number" || rating < 0 || rating > 5) {
      res
        .status(400)
        .json({ message: "Rating must be a number between 0 and 5" });
      return;
    }

    const teacher = await Teacher.findById(id);
    if (!teacher) {
      res.status(404).json({ message: "Teacher not found" });
      return;
    }

    teacher.addRating(rating);
    await teacher.save();

    res.status(200).json(teacher);
  } catch (error) {
    next(error);
  }
};

export const getTeacherStats = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;

    if (!Types.ObjectId.isValid(id)) {
      res.status(400).json({ message: "Invalid teacher ID" });
      return;
    }

    const teacher = await Teacher.findById(id).populate("classes");
    if (!teacher) {
      res.status(404).json({ message: "Teacher not found" });
      return;
    }

    const stats = {
      totalClasses: teacher.classes.length,
      rating: teacher.rating,
      totalRatings: teacher.totalRatings,
      averageRating: teacher.calculateAverageRating(),
    };

    res.status(200).json(stats);
  } catch (error) {
    next(error);
  }
};

export default {
  getAllTeachers,
  getTeacherById,
  createTeacher,
  updateTeacher,
  deleteTeacher,
  getTeacherClasses,
  updateTeacherStatus,
  addTeacherClass,
  removeTeacherClass,
  addTeacherRating,
  getTeacherStats,
};
