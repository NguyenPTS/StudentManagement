import { Response, NextFunction } from "express";
import User, { Status } from "../models/user.model";
import bcrypt from "bcryptjs";
import { AuthenticatedRequest } from "../middlewares/auth.middleware";
import {
  buildPaginatedResponse,
  escapeRegex,
  parsePagination,
} from "../utils/pagination";

export const getUsers = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { role, status, search } = req.query;
    const filter: Record<string, unknown> = {};

    if (typeof role === "string" && role) filter.role = role;
    if (typeof status === "string" && status) filter.status = status;
    if (typeof search === "string" && search.trim()) {
      const safe = { $regex: escapeRegex(search.trim()), $options: "i" };
      filter.$or = [{ name: safe }, { email: safe }];
    }

    const pagination = parsePagination(req.query as Record<string, unknown>);
    const [users, total] = await Promise.all([
      User.find(filter)
        .select("-password -resetPasswordToken -resetPasswordExpires")
        .skip(pagination.skip)
        .limit(pagination.limit),
      User.countDocuments(filter),
    ]);

    res.json(buildPaginatedResponse(users, total, pagination));
  } catch (error) {
    next(error);
  }
};

export const getUserById = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const user = await User.findById(req.params.id).select(
      "-password -resetPasswordToken -resetPasswordExpires"
    );
    if (!user) {
      res.status(404).json({ message: "Người dùng không tồn tại" });
      return;
    }
    res.json(user);
  } catch (error) {
    next(error);
  }
};

export const createUser = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { email, password, role, name, status } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      res.status(409).json({ message: "Email đã tồn tại" });
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = new User({
      email,
      password: hashedPassword,
      role,
      name,
      status: status || "active",
    });

    await user.save();
    const {
      password: _p,
      resetPasswordToken: _t,
      resetPasswordExpires: _e,
      ...userResponse
    } = user.toObject();
    res.status(201).json(userResponse);
  } catch (error) {
    next(error);
  }
};

export const updateUser = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    const { name, email, role, status, password } = req.body;

    const user = await User.findById(id);
    if (!user) {
      res.status(404).json({ message: "Người dùng không tồn tại" });
      return;
    }

    if (email && email !== user.email) {
      const existingUser = await User.findOne({ email });
      if (existingUser) {
        res.status(409).json({ message: "Email đã tồn tại" });
        return;
      }
      user.email = email;
    }

    if (name !== undefined) user.name = name;
    if (role !== undefined) user.role = role;
    if (status !== undefined) {
      if (!["active", "inactive", "blocked"].includes(status)) {
        res.status(400).json({ message: "Trạng thái không hợp lệ" });
        return;
      }
      user.status = status as Status;
    }
    if (password) {
      user.password = await bcrypt.hash(password, 10);
    }

    await user.save();

    const {
      password: _p,
      resetPasswordToken: _t,
      resetPasswordExpires: _e,
      ...userResponse
    } = user.toObject();
    res.json(userResponse);
  } catch (error) {
    next(error);
  }
};

export const deleteUser = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) {
      res.status(404).json({ message: "Người dùng không tồn tại" });
      return;
    }
    res.json({ message: "Xóa người dùng thành công" });
  } catch (error) {
    next(error);
  }
};
