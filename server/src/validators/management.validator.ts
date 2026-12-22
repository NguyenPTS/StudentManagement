import { z } from "zod";

const objectIdRegex = /^[a-fA-F0-9]{24}$/;
export const objectIdSchema = z
  .string()
  .regex(objectIdRegex, "ID không hợp lệ");

export const idParamSchema = z.object({
  id: objectIdSchema,
});

// Users
export const createUserSchema = z.object({
  name: z.string().trim().min(1, "Tên là bắt buộc").max(100),
  email: z.string().trim().email("Email không hợp lệ"),
  password: z.string().min(6, "Mật khẩu tối thiểu 6 ký tự").max(128),
  role: z.enum(["admin", "teacher", "student"]),
  status: z.enum(["active", "inactive", "blocked"]).optional(),
});

export const updateUserSchema = z
  .object({
    name: z.string().trim().min(1).max(100).optional(),
    email: z.string().trim().email("Email không hợp lệ").optional(),
    password: z.string().min(6, "Mật khẩu tối thiểu 6 ký tự").max(128).optional(),
    role: z.enum(["admin", "teacher", "student"]).optional(),
    status: z.enum(["active", "inactive", "blocked"]).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Cần ít nhất một trường để cập nhật",
  });

// Students
export const createStudentSchema = z.object({
  mssv: z.string().trim().min(1, "MSSV là bắt buộc").max(50),
  name: z.string().trim().min(1, "Họ tên là bắt buộc").max(100),
  dob: z.string().min(1, "Ngày sinh là bắt buộc"),
  email: z.string().trim().email("Email không hợp lệ"),
  class: z.string().trim().min(1, "Lớp là bắt buộc").max(50),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9]{10}$/, "Số điện thoại phải có 10 chữ số")
    .optional()
    .or(z.literal("")),
  address: z.string().trim().max(255).optional(),
  status: z.enum(["active", "inactive", "graduated"]).optional(),
  accountPassword: z.string().min(6, "Mật khẩu tối thiểu 6 ký tự").max(128).optional(),
});

export const updateStudentSchema = createStudentSchema
  .omit({ accountPassword: true })
  .partial();

export const provisionStudentAccountSchema = z.object({
  password: z.string().min(6, "Mật khẩu tối thiểu 6 ký tự").max(128),
});

// Classes
const scheduleSlotSchema = z.object({
  dayOfWeek: z.number().int().min(0).max(6),
  startTime: z.string().trim().min(1),
  endTime: z.string().trim().min(1),
});

export const createClassSchema = z.object({
  name: z.string().trim().min(1, "Tên lớp là bắt buộc").max(120),
  code: z.string().trim().min(1, "Mã lớp là bắt buộc").max(50),
  description: z.string().trim().max(500).optional(),
  teacherId: objectIdSchema.optional(),
  teacher: objectIdSchema.optional(),
  schedule: z.array(scheduleSlotSchema).optional().default([]),
  maxStudents: z.number().int().min(1).max(500).optional().default(30),
  status: z.enum(["active", "inactive"]).optional().default("active"),
  academicYear: z.string().trim().min(1, "Năm học là bắt buộc").max(30),
  semester: z.number().int().min(1).max(2),
  subject: z.string().trim().min(1, "Môn học là bắt buộc").max(120),
});

export const updateClassSchema = createClassSchema.partial();

export const classStudentBodySchema = z.object({
  studentId: objectIdSchema,
});

export const classStudentParamsSchema = z.object({
  id: objectIdSchema,
  studentId: objectIdSchema,
});

// Teachers
export const createTeacherSchema = z.object({
  user: z.object({
    name: z.string().trim().min(1, "Họ tên là bắt buộc").max(100),
    email: z.string().trim().email("Email không hợp lệ"),
    password: z.string().min(6, "Mật khẩu tối thiểu 6 ký tự").max(128),
  }),
  specialization: z.array(z.string().trim()).optional().default([]),
  qualifications: z.array(z.string().trim()).optional().default([]),
  experience: z.number().min(0).max(60).optional().default(0),
  subjects: z.array(z.string().trim()).optional().default([]),
  bio: z.string().trim().max(1000).optional(),
  contactNumber: z.string().trim().max(30).optional(),
  address: z.string().trim().max(255).optional(),
  status: z.enum(["active", "inactive", "blocked"]).optional().default("active"),
});

export const updateTeacherSchema = createTeacherSchema
  .omit({ user: true })
  .partial();

export const teacherStatusSchema = z.object({
  status: z.enum(["active", "inactive", "blocked"]),
});

export const teacherRatingSchema = z.object({
  rating: z.number().min(0).max(5),
});

export const teacherClassBodySchema = z.object({
  classId: objectIdSchema,
});

// Grades
const gradeAssignmentSchema = z.object({
  name: z.string().trim().min(1, "Tên đầu điểm là bắt buộc").max(100),
  score: z.number().min(0),
  maxScore: z.number().positive("Điểm tối đa phải > 0"),
  weight: z.number().min(0).max(1),
});

export const saveGradeSchema = z.object({
  studentId: objectIdSchema,
  classId: objectIdSchema,
  assignments: z
    .array(gradeAssignmentSchema)
    .min(1, "Cần ít nhất một đầu điểm"),
});

// Attendance
export const classIdParamSchema = z.object({
  classId: objectIdSchema,
});

export const upsertAttendanceSchema = z.object({
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Ngày điểm danh phải có định dạng YYYY-MM-DD"),
  records: z
    .array(
      z.object({
        studentId: objectIdSchema,
        status: z.enum(["present", "late", "absent", "excused"]),
        note: z.string().trim().max(200).optional(),
      })
    )
    .min(1, "Cần ít nhất một sinh viên để điểm danh"),
});
