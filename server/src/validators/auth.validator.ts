import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email("Email không hợp lệ"),
  password: z.string().min(1, "Mật khẩu là bắt buộc"),
});

export const registerSchema = z.object({
  name: z.string().trim().min(1, "Tên người dùng là bắt buộc").max(100),
  email: z.string().trim().email("Email không hợp lệ"),
  password: z.string().min(6, "Mật khẩu phải có ít nhất 6 ký tự").max(128),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(1, "Tên người dùng là bắt buộc").max(100),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Mật khẩu hiện tại là bắt buộc"),
  newPassword: z.string().min(6, "Mật khẩu mới phải có ít nhất 6 ký tự").max(128),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Email không hợp lệ"),
});

export const resetPasswordSchema = z.object({
  token: z.string().trim().min(1, "Token là bắt buộc"),
  password: z.string().min(6, "Mật khẩu mới phải có ít nhất 6 ký tự").max(128),
});
