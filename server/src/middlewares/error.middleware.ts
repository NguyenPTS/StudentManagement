import { Request, Response, NextFunction } from "express";
import mongoose from "mongoose";

export interface HttpError extends Error {
  statusCode?: number;
  code?: number;
  keyValue?: Record<string, unknown>;
}

export const errorHandler = (
  err: HttpError,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  if (process.env.NODE_ENV !== "test") {
    console.error(`[Error] ${err.name}: ${err.message}`);
  }

  if (err instanceof mongoose.Error.ValidationError) {
    const messages = Object.values(err.errors).map((e) => e.message);
    res.status(400).json({ message: messages[0] || "Dữ liệu không hợp lệ", errors: messages });
    return;
  }

  if (err instanceof mongoose.Error.CastError) {
    res.status(400).json({ message: "ID không hợp lệ" });
    return;
  }

  if (err.code === 11000) {
    const field = err.keyValue ? Object.keys(err.keyValue)[0] : "trường";
    res.status(409).json({ message: `Giá trị của ${field} đã tồn tại` });
    return;
  }

  const statusCode = err.statusCode && err.statusCode >= 400 ? err.statusCode : 500;
  const message =
    statusCode >= 500 ? "Lỗi máy chủ nội bộ" : err.message || "Yêu cầu không hợp lệ";

  res.status(statusCode).json({ message });
};
