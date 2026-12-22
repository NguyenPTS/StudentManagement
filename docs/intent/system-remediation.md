# Statement of Intent — Chuẩn hóa Hệ thống StudentManagement (P0 → P1 → P2)

- **Ngày chốt:** 2026-12-22
- **Commit mốc tham chiếu:** `4ec795b`
- **Trạng thái:** Confirmed

## Tổng quan

- **Outcome:** Khôi phục, bảo mật, tối giản và chuẩn hóa **StudentManagement** thành sản phẩm/base hoàn chỉnh chạy ổn định từ đầu đến cuối qua 3 chặng **P0 → P1 → P2** ở mức tinh gọn.
- **User:** `admin` và `teacher` (phục vụ mục đích sản phẩm hoàn chỉnh, portfolio và nền tảng phát triển tiếp).
- **Constraint:** Tuân thủ kỷ luật tối giản (`ponytail`), không over-engineer hay thêm hạ tầng nặng (không Redis/Docker/E2E browser suite); mọi bước kiểm chứng phải có output thực thi thật.

## Phạm vi thực hiện

### P0 — Khôi phục hoạt động & Vá lỗ hổng Critical
- **Bảo mật Backend:**
  - Khóa `POST /auth/register`: bỏ qua `role` từ client, server luôn gán `role: "teacher"` và `status: "active"` (chỉ `admin` mới tạo được tài khoản `admin` qua `/users` hoặc `seed`).
  - Hash mật khẩu bằng `bcryptjs` khi tạo giáo viên trong `createTeacher`.
  - Di chuyển 4 route `GET /classes`, `GET /classes/:id`, `GET /classes/:id/students`, `GET /classes/:id/stats` vào sau `authenticateJWT`.
  - Xóa toàn bộ log in ra `req.headers`, JWT token, hoặc object `user` (chứa password hash) ở cả server và client.
- **Phiên đăng nhập (Auth & Session):**
  - Chuyển Frontend sang `httpOnly` + `sameSite: "lax"` cookie (`withCredentials: true`), bổ sung `POST /auth/logout`, và gọi `GET /auth/me` trong `AuthContext` khi tải lại trang.
  - Backend `authenticateJWT` đọc JWT từ cookie và vẫn hỗ trợ `Authorization: Bearer` header cho Swagger / API test.
- **Kích hoạt & ổn định khung ứng dụng:**
  - Mount `grade.routes` và `password.routes` vào `server/src/index.ts`; bổ sung global error handler (không trả stack trace / raw `error` object cho client).
  - Sửa lỗi import gãy, bổ sung `<Outlet />` cho `Layout`, thống nhất `ProtectedRoute` và đồng bộ đường dẫn router để Frontend build và chạy được.

### P1 — Đồng bộ Contract & Dọn dẹp (`ponytail`)
- **Sửa lỗi logic hiện hữu:**
  - `class.controller.ts`: sửa `removeStudent` (khớp param/body) và `create` (`req.user.id` thay cho `req.user._id`).
  - `grade.controller.ts`: đảm bảo `finalGrade` luôn được tính và lưu khi tạo/cập nhật điểm; sửa logic sort theo tên sinh viên.
  - `teacher.model.ts` & `teacher.controller.ts`: sửa công thức `calculateAverageRating()`, virtual `fullName`, và bộ lọc tìm kiếm theo tên giáo viên.
  - `student.controller.ts`: `updateStudent` cập nhật đầy đủ các trường hợp lệ (`name`, `mssv`, `email`, `dob`, `class`, `phone`, `address`, `status`).
  - `server/src/seed/admin.seed.ts`: sửa mật khẩu rỗng `""` và bổ sung trường bắt buộc `name`.
- **Đồng bộ FE–BE Contract (7 module cốt lõi):** `Auth`, `Users`, `Students`, `Classes`, `Teachers`, `Grades`, và `Reset Password` (chuyển Frontend `ResetPassword` khớp luồng token `/password/forgot`, `/password/verify/:token`, `/password/reset` của Backend).
- **Xóa triệt để dead code & package dư thừa:**
  - Backend: xóa `server/prisma/`, `server/src/seed.ts`, `server/src/app.ts`, `server/src/libs/google/firebase/`, `server/src/middleware/` và `server/src/middlewares/role.middleware.ts` (gộp về 1 middleware auth/RBAC duy nhất), `server/src/services/jwt.ts` nếu không dùng; gỡ `@prisma/client`, `bcrypt`, `firebase-admin`, `morgan`, `express-list-endpoints`, `chalk`.
  - Frontend: xóa file `.code-workspace` nằm nhầm trong `src/components/`, xóa `@radix-ui/*` và `components/ui/*` thừa, xóa các `use-toast`, `ProtectedRoute`/`PrivateRoute`/`RoleGuard`, `Layout` và thư mục trang trùng lặp; thống nhất về **1 hệ UI (Ant Design + Tailwind)** và **1 cây route phẳng**: `/dashboard`, `/students`, `/classes`, `/teachers`, `/grades`, `/users`, `/profile`, `/login`, `/register`, `/reset-password`.
  - Cắt bỏ các hàm FE không có backend (`soft-delete/restore`, `bulk`, `import/export`, `notify`, `activity logs`, `email verification`).

### P2 — Hardening, Kiểm thử & Tài liệu
- **Hardening API:** Validate đầu vào bằng Zod tại API boundary; thêm `helmet`; thêm rate limiting cho `/auth` và `/password`; cấu hình CORS chặt theo `FRONTEND_URL` với `credentials: true`; bổ sung pagination cho các list endpoints (`users`, `classes`, `students`, `teachers`, `grades`) và escape input trước khi đưa vào `$regex`.
- **Cài đặt & Kiểm thử:** Cài `node_modules` cho cả `server/` và `frontend/`; viết bộ test nền tập trung cho Backend (Auth, RBAC, Zod validation, các bug logic cốt lõi — chạy độc lập không cần MongoDB ngoài) và smoke test cho Auth/ProtectedRoute trên Frontend.
- **Tài liệu:** Tạo `.env.example` (server & frontend), viết lại `README.md` đúng thực tế, và ghi các ADR cốt lõi trong `docs/decisions/` (chọn MongoDB/Mongoose, cơ chế Cookie + Bearer JWT, hệ UI Ant Design + Tailwind).

## Tiêu chí hoàn thành (Success Criteria)

- [ ] `tsc --noEmit` ở cả `server/` và `frontend/` pass không lỗi.
- [ ] `frontend` production build (`npm run build`) pass.
- [ ] Toàn bộ test nền Backend và Frontend pass trong lần chạy độc lập.
- [ ] Không còn lỗ hổng mức Critical/High chưa xử lý từ review bảo mật và `npm audit`.
- [ ] `README.md`, `.env.example`, Swagger và ADRs phản ánh chính xác mã nguồn hiện tại.

## Ngoài phạm vi (Out of Scope)

- Không nâng cấp hoặc thay đổi tech stack nền tảng (giữ nguyên Create React App, Express 5, Mongoose, Ant Design + Tailwind).
- Không xây dựng backend mới cho các hàm FE chưa từng tồn tại (`soft-delete/restore`, `bulk actions`, `import/export` file, `notify`, `activity logs`, `email verification`).
- Không dựng bộ test E2E trình duyệt (Playwright/Cypress) hay hạ tầng triển khai production (Docker/CI/CD/Redis).
