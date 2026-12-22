import { Request, Response, NextFunction } from "express";
import bcrypt from "bcryptjs";
import Student from "../models/student.model";
import User from "../models/user.model";
import { AuthenticatedRequest } from "../middlewares/auth.middleware";
import {
  buildPaginatedResponse,
  escapeRegex,
  parsePagination,
} from "../utils/pagination";

export const getStudents = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const {
      name,
      search,
      mssv,
      class: classFilter,
      status,
    } = req.query;
    const filter: Record<string, unknown> = {};
    const nameTerm =
      (typeof name === "string" && name.trim()) ||
      (typeof search === "string" && search.trim()) ||
      "";
    if (nameTerm) {
      const safe = { $regex: escapeRegex(nameTerm), $options: "i" };
      filter.$or = [{ name: safe }, { mssv: safe }, { email: safe }];
    }
    if (typeof mssv === "string" && mssv.trim()) filter.mssv = mssv.trim();
    if (typeof classFilter === "string" && classFilter.trim()) {
      filter.class = classFilter.trim();
    }
    if (typeof status === "string" && status) filter.status = status;

    const pagination = parsePagination(req.query as Record<string, unknown>);
    const [students, total] = await Promise.all([
      Student.find(filter).skip(pagination.skip).limit(pagination.limit),
      Student.countDocuments(filter),
    ]);
    res.json(buildPaginatedResponse(students, total, pagination));
  } catch (error) {
    next(error);
  }
};

export const getStudentById = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const student = await Student.findById(req.params.id);
    if (!student) {
      res.status(404).json({ message: "Student not found" });
      return;
    }
    res.json(student);
  } catch (error) {
    next(error);
  }
};

export const createStudent = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const {
      name,
      mssv,
      email,
      dob,
      class: classFilter,
      phone,
      address,
      status = "active",
      accountPassword,
    } = req.body;

    const existingStudent = await Student.findOne({ $or: [{ mssv }, { email }] });
    if (existingStudent) {
      res.status(409).json({
        message:
          existingStudent.mssv === mssv
            ? "MSSV đã tồn tại"
            : "Email đã tồn tại",
      });
      return;
    }

    let createdUserId: unknown = undefined;
    if (accountPassword) {
      const existingUser = await User.findOne({ email });
      if (existingUser) {
        res.status(409).json({
          message: "Email đã được sử dụng cho một tài khoản khác",
        });
        return;
      }

      const hashedPassword = await bcrypt.hash(accountPassword, 10);
      const user = new User({
        name,
        email,
        password: hashedPassword,
        role: "student",
        status: "active",
      });
      await user.save();
      createdUserId = user._id;
    }

    const student = new Student({
      name,
      mssv,
      email,
      dob: new Date(dob),
      class: classFilter,
      ...(phone ? { phone } : {}),
      address,
      status,
      ...(createdUserId ? { user: createdUserId } : {}),
    });

    await student.save();
    res.status(201).json(student);
  } catch (error) {
    next(error);
  }
};

export const provisionStudentAccount = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    const { password } = req.body;

    const student = await Student.findById(id);
    if (!student) {
      res.status(404).json({ message: "Không tìm thấy sinh viên" });
      return;
    }

    if (student.user) {
      res.status(409).json({ message: "Sinh viên này đã được cấp tài khoản" });
      return;
    }

    const existingUser = await User.findOne({ email: student.email });
    if (existingUser) {
      res.status(409).json({
        message: "Email của sinh viên đã tồn tại trong danh sách người dùng",
      });
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = new User({
      name: student.name,
      email: student.email,
      password: hashedPassword,
      role: "student",
      status: "active",
    });
    await user.save();

    student.user = user._id;
    await student.save();

    res.status(201).json({
      student,
      account: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const updateStudent = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const {
      name,
      mssv,
      email,
      dob,
      class: classFilter,
      phone,
      address,
      status,
    } = req.body;

    const updateFields: Record<string, unknown> = {};
    if (name !== undefined) updateFields.name = name;
    if (mssv !== undefined) updateFields.mssv = mssv;
    if (email !== undefined) updateFields.email = email;
    if (dob !== undefined) updateFields.dob = new Date(dob);
    if (classFilter !== undefined) updateFields.class = classFilter;
    if (phone !== undefined) updateFields.phone = phone;
    if (address !== undefined) updateFields.address = address;
    if (status !== undefined) updateFields.status = status;

    const student = await Student.findByIdAndUpdate(
      req.params.id,
      updateFields,
      { new: true, runValidators: true }
    );
    if (!student) {
      res.status(404).json({ message: "Student not found" });
      return;
    }
    res.json(student);
  } catch (error) {
    next(error);
  }
};

export const deleteStudent = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const student = await Student.findByIdAndDelete(req.params.id);
    if (!student) {
      res.status(404).json({ message: "Student not found" });
      return;
    }
    res.json({ message: "Student deleted successfully" });
  } catch (error) {
    next(error);
  }
};
