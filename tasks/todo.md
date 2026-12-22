# Task List: StudentManagement System Remediation (V1)

> Nguồn kế hoạch: [tasks/plan.md](plan.md) | Nguồn đặc tả: [SPEC.md](../SPEC.md)

---

## Phase 1 — P0: Nền tảng, Bảo mật Critical & Khôi phục Build

### Task 1: Cài dependencies nền & chuẩn hóa scripts `typecheck` / `test`
- [x] **Trạng thái:** Done

**Description:** Cài `node_modules` cho cả `server/` và `frontend/`, thêm các package P0/P2 tối thiểu ở `server/` (`cookie-parser`, `@types/cookie-parser`, `zod`, `helmet`, `express-rate-limit`, `jest`, `ts-jest`, `supertest`, `@types/jest`, `@types/supertest`), cấu hình `server/jest.config.ts`, và thêm script `typecheck`, `build`, `test` chuẩn.

**Acceptance criteria:**
- [x] `server/node_modules` và `frontend/node_modules` cài đặt thành công với lockfile hợp lệ.
- [x] `server/package.json` có đủ scripts `typecheck`, `build`, `test`; `frontend/package.json` có script `typecheck`.
- [x] `server/jest.config.ts` cấu hình `ts-jest` sẵn sàng chạy `npm test`.

**Verification:**
- [x] `server`: `node ./node_modules/typescript/bin/tsc --version` và `npx jest --version` (hoặc qua `npm run`).
- [x] `frontend`: `node ./node_modules/typescript/bin/tsc --version`.

**Dependencies:** None

**Files likely touched:**
- `server/package.json`
- `server/jest.config.ts`
- `frontend/package.json`

**Estimated scope:** Small (3 files)

---

### Task 2: Chuẩn hóa env fail-fast & bộ middleware lõi Backend
- [x] **Trạng thái:** Done

**Description:** Tạo `server/src/config/env.ts` kiểm tra biến môi trường bắt buộc (fail fast khi thiếu `JWT_SECRET` ở runtime, không có fallback chuỗi cứng). Hợp nhất xác thực/phân quyền trong `server/src/middlewares/auth.middleware.ts` (ưu tiên đọc `req.cookies?.access_token`, fallback `Authorization: Bearer`, xóa toàn bộ `console.log` headers/token). Thêm `server/src/middlewares/error.middleware.ts` ẩn stack trace và làm sạch `logger.middleware.ts`.

**Acceptance criteria:**
- [x] `authenticateJWT` đọc JWT từ cookie `access_token` và fallback Bearer header, không log `req.headers` hay token.
- [x] Không còn chuỗi fallback `'your-secret-key'` ở middleware xác thực.
- [x] `errorHandler` trả JSON nhất quán cho lỗi Mongoose (`CastError`, `ValidationError`, duplicate key `11000`) và lỗi 500 mà không lộ `stack` hay raw `error`.

**Verification:**
- [x] `server`: `npm run typecheck` (kiểm tra các file mới không lỗi kiểu).
- [x] Manual check: grep `req.headers` và `your-secret-key` trong `server/src/middlewares/`.

**Dependencies:** Task 1

**Files likely touched:**
- `server/src/config/env.ts`
- `server/src/middlewares/auth.middleware.ts`
- `server/src/middlewares/error.middleware.ts`
- `server/src/middlewares/logger.middleware.ts`

**Estimated scope:** Medium (4 files)

---

### Task 3: Vá Auth Critical, chuyển phiên `httpOnly` Cookie & ghép `app.ts` / `index.ts`
- [x] **Trạng thái:** Done

**Description:** Sửa `auth.controller.ts` để khóa `POST /auth/register` luôn gán `role: "teacher"` và `status: "active"` (bỏ qua `req.body.role`), set `httpOnly` + `sameSite: "lax"` cookie khi login/register, thêm `POST /auth/logout`, `PATCH /auth/me` (đổi `name`), `POST /auth/change-password`, xóa toàn bộ log token/user. Sửa `resetPasswordExpires` default trong `user.model.ts`. Tái cấu trúc `server/src/app.ts` thành Express app thuần mount đủ 7 route (`/auth`, `/users`, `/students`, `/classes`, `/teachers`, `/grades`, `/password`, `/api-docs`) + `cookieParser()` + `errorHandler`, và `server/src/index.ts` chỉ kết nối MongoDB + `listen`.

**Acceptance criteria:**
- [x] `POST /auth/register` với `{ role: "admin" }` luôn tạo user `role: "teacher"`.
- [x] `POST /auth/login` và `POST /auth/register` gắn cookie `access_token` (`httpOnly: true`, `sameSite: "lax"`); `POST /auth/logout` xóa cookie.
- [x] `PATCH /auth/me` và `POST /auth/change-password` hoạt động đúng cho user đang đăng nhập.
- [x] `server/src/app.ts` mount đầy đủ 7 module routes + `errorHandler`, được `index.ts` import.

**Verification:**
- [x] `server`: `npm run typecheck`.
- [x] Manual check: xác nhận `auth.controller.ts` không còn `console.log` token/user.

**Dependencies:** Task 2

**Files likely touched:**
- `server/src/models/user.model.ts`
- `server/src/controllers/auth.controller.ts`
- `server/src/routes/auth.routes.ts`
- `server/src/app.ts`
- `server/src/index.ts`

**Estimated scope:** Medium (5 files)

---

### Task 4: Vá Critical ở `classes`, `teachers` & xóa log nhạy cảm `students`
- [x] **Trạng thái:** Done

**Description:** Đưa 4 route `GET /classes`, `GET /classes/:id`, `GET /classes/:id/students`, `GET /classes/:id/stats` vào sau `router.use(authenticateJWT)` và cập nhật route xóa sinh viên thành `DELETE /:id/students/:studentId`. Hash mật khẩu bằng `bcryptjs` khi tạo tài khoản trong `teacher.controller.ts#createTeacher`. Xóa toàn bộ `console.log` in `req.headers` và dữ liệu nhạy cảm trong `student.controller.ts`.

**Acceptance criteria:**
- [x] Mọi route trong `class.routes.ts` đều yêu cầu `authenticateJWT`.
- [x] `createTeacher` luôn hash `userData.password` bằng `bcryptjs` trước khi lưu `User`.
- [x] `student.controller.ts` không còn log `req.headers` hay dữ liệu request nhạy cảm.

**Verification:**
- [x] `server`: `npm run typecheck`.
- [x] Manual check: grep `req.headers` trên toàn bộ `server/src/`.

**Dependencies:** Task 2

**Files likely touched:**
- `server/src/routes/class.routes.ts`
- `server/src/controllers/teacher.controller.ts`
- `server/src/controllers/student.controller.ts`

**Estimated scope:** Small (3 files)

---

### Checkpoint P0-BE: Sau Tasks 1–4
- [x] `server`: `npm run typecheck` pass với exit code `0`.
- [x] Không còn lỗ hổng Critical ở `register`, `createTeacher`, `class.routes`, hay log headers/token trên backend.

---

### Task 5: Chuyển Frontend Auth sang Cookie + `/auth/me` & thống nhất `ProtectedRoute`
- [x] **Trạng thái:** Done

**Description:** Bật `withCredentials: true` trong `axiosInstance.ts`, xóa việc đọc/ghi JWT vào `localStorage` và xóa log headers/request nhạy cảm; sửa redirect 401 sang `/login`. Cập nhật `AuthContext.tsx` gọi `GET /auth/me` khi mount (kèm trạng thái `loading`), bổ sung `logout` gọi `POST /auth/logout` và `refreshUser`. Chuẩn hóa `components/ProtectedRoute.tsx` hỗ trợ `allowedRoles` + trạng thái `loading`. Cập nhật `Login.tsx` chuyển hướng về `/dashboard` và link đúng `/register`, `/reset-password`.

**Acceptance criteria:**
- [x] `axiosInstance` gửi cookie tự động (`withCredentials: true`) và không lưu/đọc `token` trong `localStorage`.
- [x] Reload trang giữ nguyên phiên đăng nhập thông qua `GET /auth/me` và hiển thị `<Loading />` trong lúc kiểm tra.
- [x] `ProtectedRoute` chặn chưa đăng nhập về `/login` và chặn sai vai trò về `/dashboard`.

**Verification:**
- [x] `frontend`: kiểm tra không còn `localStorage.getItem('token')` hoặc redirect `/auth/login` trong các file vừa sửa.

**Dependencies:** Task 3

**Files likely touched:**
- `frontend/src/services/axiosInstance.ts`
- `frontend/src/services/userService.ts`
- `frontend/src/context/AuthContext.tsx`
- `frontend/src/components/ProtectedRoute.tsx`
- `frontend/src/pages/auth/Login.tsx`

**Estimated scope:** Medium (5 files)

---

### Task 6: Khôi phục Layout `<Outlet />`, Sidebar phẳng & Router Frontend
- [x] **Trạng thái:** Done

**Description:** Cập nhật `components/layout/Layout.tsx` render `<Outlet />` (hoặc `{children ?? <Outlet />}`), sửa `Sidebar.tsx` dùng menu phẳng theo role (`/dashboard`, `/students`, `/classes`, `/teachers`, `/grades`, `/users`, `/profile`). Sửa toàn bộ import gãy trong `routes/index.tsx` trỏ về các trang hợp lệ và định nghĩa đầy đủ cây route phẳng (`/`, `/dashboard`, `/students/*`, `/classes/*`, `/teachers/*`, `/grades`, `/users/*`, `/profile`, `/login`, `/register`, `/reset-password`, `/reset-password/:token`). Sửa điều hướng trong `register.tsx` về `/login`.

**Acceptance criteria:**
- [x] `routes/index.tsx` không còn bất kỳ import hỏng hay sai hoa/thường (`register.tsx`).
- [x] `<Layout />` hiển thị đúng các route con qua `<Outlet />`; `/` tự động redirect về `/dashboard`.
- [x] `Sidebar` và `Login`/`Register` dùng chung 1 hệ đường dẫn phẳng thống nhất.

**Verification:**
- [x] `frontend`: `npm run typecheck` và `npm run build` pass không lỗi.

**Dependencies:** Task 5

**Files likely touched:**
- `frontend/src/components/layout/Layout.tsx`
- `frontend/src/components/layout/Sidebar.tsx`
- `frontend/src/routes/index.tsx`
- `frontend/src/pages/auth/register.tsx`
- `frontend/src/pages/dashboard/index.tsx`

**Estimated scope:** Medium (5 files)

---

### Checkpoint P0 (Full): Sau Tasks 1–6
- [x] `server`: `npm run typecheck` pass.
- [x] `frontend`: `npm run typecheck` và `npm run build` pass sạch lỗi.
- [x] Toàn bộ mục tiêu P0 trong `SPEC.md` hoàn tất.

---

## Phase 2 — P1: Sửa Bug Logic, Đồng bộ Contract & Dọn Dead Code (`ponytail`)

### Task 7: Sửa bug logic Class, Grade, Student & Admin Seed
- [x] **Trạng thái:** Done

**Description:** Sửa `class.controller.ts` (`removeStudent` đọc `req.params.studentId`, `create` dùng `req.user?.id`, allowlist fields khi create/update thay vì `...req.body`). Sửa `grade.controller.ts` tính và lưu chính xác `finalGrade` (không bị bỏ qua bởi `findOneAndUpdate`) và sort danh sách điểm theo tên sinh viên sau populate. Sửa `student.controller.ts#updateStudent` cập nhật đầy đủ các trường hợp lệ (`name`, `mssv`, `email`, `dob`, `class`, `phone`, `address`, `status`). Sửa `admin.seed.ts` dùng mật khẩu hợp lệ + có `name`.

**Acceptance criteria:**
- [x] `DELETE /classes/:id/students/:studentId` xóa đúng `studentId` khỏi lớp; `POST /classes` gán đúng `req.user.id`.
- [x] `POST /grades` luôn tính và lưu đúng `finalGrade` theo trọng số thang 10.
- [x] `PUT /students/:id` cập nhật được đầy đủ các trường thông tin sinh viên.
- [x] `admin.seed.ts` tạo được user admin hợp lệ qua Mongoose validation.

**Verification:**
- [x] `server`: `npm run typecheck`.

**Dependencies:** Checkpoint P0

**Files likely touched:**
- `server/src/controllers/class.controller.ts`
- `server/src/controllers/grade.controller.ts`
- `server/src/controllers/student.controller.ts`
- `server/src/seed/admin.seed.ts`

**Estimated scope:** Medium (4 files)

---

### Task 8: Sửa bug logic Teacher & chuẩn hóa Grade / Password routes
- [x] **Trạng thái:** Done

**Description:** Sửa `teacher.model.ts` (`calculateAverageRating()` trả `this.rating` thay vì chia lại cho `totalRatings`; virtual `fullName` dùng `user.name`). Sửa `teacher.controller.ts` tìm kiếm `search` theo `user.name` bằng cách tra `User` trước rồi lọc `user: { $in: ids }`, và allowlist fields khi `updateTeacher`. Chuyển `grade.routes.ts` sang dùng duy nhất `middlewares/auth.middleware.ts` (`authenticateJWT`, `authorizeRole`) và cho phép `admin` & `teacher` quản lý điểm theo spec. Sửa `password.controller.ts#forgotPassword` trả thông báo chung (tránh user enumeration) và dùng `next(error)` nhất quán.

**Acceptance criteria:**
- [x] `teacher.addRating` + `calculateAverageRating()` tính đúng điểm trung bình không bị chia đôi.
- [x] `GET /teachers?search=<tên>` tìm khớp theo `User.name`, `subjects`, `specialization`.
- [x] `grade.routes.ts` không còn import từ thư mục cũ `server/src/middleware/`.
- [x] `POST /password/forgot` không tiết lộ email có tồn tại hay không qua status 404.

**Verification:**
- [x] `server`: `npm run typecheck`.

**Dependencies:** Checkpoint P0

**Files likely touched:**
- `server/src/models/teacher.model.ts`
- `server/src/controllers/teacher.controller.ts`
- `server/src/routes/grade.routes.ts`
- `server/src/controllers/password.controller.ts`

**Estimated scope:** Medium (4 files)

---

### Task 9: Đồng bộ Frontend Services & cắt hàm không có Backend
- [x] **Trạng thái:** Done

**Description:** Gộp `studentApi.ts` vào `studentService.ts` (dùng `baseURL` của `axiosInstance`, bỏ hardcode `localhost:5000` và cắt `softDelete`/`restore`/`bulk*`). Cắt các hàm không có backend khỏi `classService.ts` (`importStudents`, `exportClassData`, `sendNotification`, `getActivityLogs`, `getGrades`/`updateGrades`) và sửa `getStatistics` gọi `/classes/:id/stats`. Tạo `gradeService.ts` gọn gọi `/grades/*`. Cắt các hàm không có backend khỏi `userService.ts`, giữ đủ `auth` (`login`, `register`, `logout`, `getMe`, `updateProfile` → `PATCH /auth/me`, `changePassword` → `POST /auth/change-password`), `password` (`/password/forgot`, `/password/verify/:token`, `/password/reset`), và `users` CRUD. Khớp kiểu dữ liệu `teacherService.ts`.

**Acceptance criteria:**
- [x] 100% method trong 5 service FE khớp đúng URL và HTTP method trên Backend.
- [x] Không còn hardcode `http://localhost:5000` hay log token trong `services/`.

**Verification:**
- [x] `frontend`: `npm run typecheck`.

**Dependencies:** Task 7, Task 8

**Files likely touched:**
- `frontend/src/services/studentService.ts`
- `frontend/src/services/classService.ts`
- `frontend/src/services/teacherService.ts`
- `frontend/src/services/gradeService.ts`
- `frontend/src/services/userService.ts`

**Estimated scope:** Medium (5 files)

---

### Task 10: Hoàn thiện UI cho Teacher, Grade, Reset Password & Profile
- [x] **Trạng thái:** Done

**Description:** Tạo `pages/management/teachers/list/TeacherList.tsx` (bảng Ant Design chuẩn CRUD) và hoàn thiện `pages/management/teachers/forms/TeacherForm.tsx` khớp payload `POST/PUT /teachers`. Nối `GradeManagement.tsx` sang `gradeService` (`/grades/class/:classId` và `POST /grades`). Cập nhật `ResetPassword.tsx` dùng luồng token của backend (`/password/forgot`, `/password/verify/:token`, `/password/reset`). Chuẩn hóa `pages/profile/Profile.tsx` gọi `PATCH /auth/me` & `POST /auth/change-password`, đồng thời dọn các call `resetPassword` không tồn tại trong `UserManagement.tsx`.

**Acceptance criteria:**
- [x] `TeacherList` và `TeacherForm` hiển thị, tạo, sửa, xóa khớp contract backend.
- [x] `GradeManagement` tải danh sách điểm theo lớp và lưu điểm qua `/grades`.
- [x] `ResetPassword` hỗ trợ gửi email quên mật khẩu và đặt lại mật khẩu qua `:token`.
- [x] `Profile` cập nhật tên và đổi mật khẩu qua `/auth/me` và `/auth/change-password`.

**Verification:**
- [x] `frontend`: `npm run typecheck` và `npm run build`.

**Dependencies:** Task 9

**Files likely touched:**
- `frontend/src/pages/management/teachers/list/TeacherList.tsx`
- `frontend/src/pages/management/teachers/forms/TeacherForm.tsx`
- `frontend/src/pages/management/grades/GradeManagement.tsx`
- `frontend/src/pages/auth/ResetPassword.tsx`
- `frontend/src/pages/profile/Profile.tsx`

**Estimated scope:** Medium (5 files)

---

### Checkpoint P1-Contract: Sau Tasks 7–10
- [x] Toàn bộ 7 module khớp FE–BE.
- [x] `server` & `frontend` pass `npm run typecheck`; `frontend` pass `npm run build`.

---

### Task 11: Xóa dead code & gỡ package thừa Backend
- [x] **Trạng thái:** Done

**Description:** Xóa toàn bộ tệp chết/trùng lặp trên Backend (`server/prisma/`, `server/src/seed.ts`, `server/src/libs/google/firebase/`, `server/src/middleware/`, `server/src/middlewares/role.middleware.ts`, `server/src/services/jwt.ts`) và gỡ 6 dependency không sử dụng (`@prisma/client`, `bcrypt`, `firebase-admin`, `morgan`, `express-list-endpoints`, `chalk`) khỏi `server/package.json`.

**Acceptance criteria:**
- [x] Không còn file Prisma, Firebase stub, `middleware/` cũ hay `role.middleware.ts` trong `server/`.
- [x] `server/package.json` chỉ còn các package thực sự được dùng.

**Verification:**
- [x] `server`: `npm install` (cập nhật lockfile sạch) & `npm run typecheck`.

**Dependencies:** Checkpoint P1-Contract

**Files likely touched:**
- `server/package.json`
- (Xóa các thư mục/file chết liệt kê ở trên)

**Estimated scope:** Medium (cleanup)

---

### Task 12: Xóa dead code & gỡ package thừa Frontend
- [x] **Trạng thái:** Done

**Description:** Xóa các thư mục/file trùng lặp & chết trên Frontend (`pages/admin/`, `pages/teacher/`, `pages/shared/`, `pages/Profile.tsx` cũ sau khi hợp nhất vào `pages/profile/Profile.tsx`, `routes/admin.routes.tsx`, `routes/teacher.routes.tsx`, `routes/PrivateRoute.tsx`, `layouts/DashboardLayout.tsx`, `components/auth/`, `components/guards/`, `components/ui/`, `hooks/use-toast.ts`, `services/studentApi.ts`, `components/StudentManagement.code-workspace`, `craco.config.js`), cập nhật lại mọi import liên quan (nếu có file còn tham chiếu `components/ui/`), và gỡ `@radix-ui/*`, `@craco/craco`, `class-variance-authority`, `clsx`, `tailwind-merge` (và `react-hook-form`/`@hookform/resolvers`/`zod` nếu không còn import) khỏi `frontend/package.json`.

**Acceptance criteria:**
- [x] Grep không còn import trỏ vào `components/ui`, `@radix-ui`, `pages/admin`, `pages/teacher`, `pages/shared`, `studentApi`, hay `PrivateRoute`.
- [x] Chỉ còn duy nhất 1 hệ UI (Ant Design + Tailwind), 1 `ProtectedRoute`, 1 `Layout`, 1 cây `routes/index.tsx`.

**Verification:**
- [x] `frontend`: `npm install`, `npm run typecheck`, `npm run build` đều pass.

**Dependencies:** Checkpoint P1-Contract

**Files likely touched:**
- `frontend/package.json`
- `frontend/src/pages/management/index.tsx`
- (Xóa các thư mục/file chết liệt kê ở trên)

**Estimated scope:** Medium (cleanup)

---

### Checkpoint P1 (Full): Sau Tasks 7–12
- [x] `server` & `frontend` pass `npm run typecheck`.
- [x] `frontend` pass `npm run build`.
- [x] Không còn dead code hay dependency trùng lặp theo `SPEC.md`.

---

## Phase 3 — P2: Hardening API, Kiểm thử Nền & Tài liệu

### Task 13: Bật `helmet`, rate limiting, CORS chặt, `validate` middleware & `pagination` util
- [x] **Trạng thái:** Done

**Description:** Cấu hình `helmet()`, CORS chỉ cho phép `FRONTEND_URL` với `credentials: true`, và `express-rate-limit` cho `/auth` và `/password` trong `server/src/app.ts`. Tạo `middlewares/validate.middleware.ts` (xử lý an toàn Express 5 cho `body`/`params`/`query`, trả 422 kèm chi tiết lỗi) và `utils/pagination.ts` (`parsePagination`, `buildPaginatedResponse`, `escapeRegex`). Tạo Zod schemas cho `auth` và `password`.

**Acceptance criteria:**
- [x] Response có security headers từ `helmet`; CORS chỉ chấp nhận `FRONTEND_URL` với `credentials: true`.
- [x] Rate limiter chặn sau 10 lần/15 phút ở `/auth/login`, `/auth/register`, `/password/forgot`, `/password/reset` (có thể bypass/cấu hình qua env cho test).
- [x] `validate` middleware trả 422 chuẩn khi dữ liệu sai.

**Verification:**
- [x] `server`: `npm run typecheck`.

**Dependencies:** Checkpoint P1

**Files likely touched:**
- `server/src/app.ts`
- `server/src/middlewares/validate.middleware.ts`
- `server/src/utils/pagination.ts`
- `server/src/validators/auth.validator.ts`
- `server/src/routes/auth.routes.ts` + `server/src/routes/password.routes.ts`

**Estimated scope:** Medium (5–6 files)

---

### Task 14: Gắn Zod validation ở toàn bộ API route boundaries (5 resource quản lý)
- [x] **Trạng thái:** Done

**Description:** Tạo `server/src/validators/management.validator.ts` chứa Zod schemas cho `users`, `students`, `classes`, `teachers`, `grades` (gồm validate ObjectId params và allowlist body fields). Gắn `validate(...)` vào các route tương ứng.

**Acceptance criteria:**
- [x] Mọi endpoint `POST`/`PUT`/`PATCH` của 5 resource đều validate bằng Zod và chỉ nhận các field trong allowlist (chống Mass Assignment).
- [x] Request body/param sai định dạng trả HTTP 422 kèm `errors`.

**Verification:**
- [x] `server`: `npm run typecheck`.

**Dependencies:** Task 13

**Files likely touched:**
- `server/src/validators/management.validator.ts`
- `server/src/routes/user.routes.ts`
- `server/src/routes/student.routes.ts`
- `server/src/routes/class.routes.ts`
- `server/src/routes/teacher.routes.ts` + `server/src/routes/grade.routes.ts`

**Estimated scope:** Medium (6 files, mechanical route wiring)

---

### Task 15: Chuẩn hóa Pagination envelope & `escapeRegex` trên BE–FE
- [x] **Trạng thái:** Done

**Description:** Áp dụng `parsePagination`, `buildPaginatedResponse` (`{ data, pagination: { total, page, limit, pages } }`) và `escapeRegex` trong `getUsers`, `getStudents`, `getAll` (classes), `getAllTeachers`, và `getClassGrades`. Cập nhật các Frontend services (`userService`, `studentService`, `classService`, `teacherService`, `gradeService`) đọc đúng envelope `{ data, pagination }` để UI không bị lỗi.

**Acceptance criteria:**
- [x] Tất cả list endpoints trả thống nhất `{ data, pagination }` với `limit` có trần tối đa (ví dụ max 100).
- [x] Mọi `$regex` filter đều qua `escapeRegex` (tránh ReDoS / lỗi regex với ký tự đặc biệt).
- [x] Frontend services parse đúng `{ data, pagination }` và toàn bộ trang list + Dashboard hoạt động bình thường.

**Verification:**
- [x] `server` & `frontend`: `npm run typecheck`; `frontend`: `npm run build`.

**Dependencies:** Task 14

**Files likely touched:**
- `server/src/controllers/user.controller.ts`
- `server/src/controllers/student.controller.ts`
- `server/src/controllers/class.controller.ts`
- `server/src/controllers/teacher.controller.ts`
- `frontend/src/services/` (cập nhật đọc `response.data.data`)

**Estimated scope:** Medium

---

### Checkpoint P2-Hardening: Sau Tasks 13–15
- [x] `server` & `frontend` pass `npm run typecheck`.
- [x] `frontend` pass `npm run build`.

---

### Task 16: Viết bộ test nền Backend (Auth, RBAC, Validation, Domain Logic)
- [x] **Trạng thái:** Done

**Description:** Viết 3 bộ test Jest + Supertest độc lập (mock Mongoose models, không cần MongoDB ngoài):
1. `auth.test.ts`: Register khóa cứng `role: "teacher"`; Login set `httpOnly` cookie & ẩn password; Logout xóa cookie; `/auth/me` 401/200 với cả cookie và Bearer; `PATCH /auth/me` & `POST /auth/change-password`.
2. `rbac-and-validation.test.ts`: 4 route `GET /classes*` trả 401 khi chưa auth; `/users` trả 403 với `teacher`; Zod trả 422; `helmet` header có mặt; rate limiter trả 429 khi vượt ngưỡng.
3. `domain-logic.test.ts`: `createTeacher` hash password; `removeStudent` xóa đúng `studentId`; `createOrUpdateGrade` tính & lưu đúng `finalGrade`; `teacher.addRating` + `calculateAverageRating()` chính xác; `escapeRegex` & pagination.

**Acceptance criteria:**
- [x] Toàn bộ test Backend chạy độc lập không cần MongoDB ngoài và pass 100%.

**Verification:**
- [x] `server`: `npm test`.

**Dependencies:** Checkpoint P2-Hardening

**Files likely touched:**
- `server/src/__tests__/auth.test.ts`
- `server/src/__tests__/rbac-and-validation.test.ts`
- `server/src/__tests__/domain-logic.test.ts`

**Estimated scope:** Medium (3 files)

---

### Task 17: Viết smoke test Frontend & rà soát `npm audit`
- [x] **Trạng thái:** Done

**Description:** Viết `frontend/src/__tests__/AuthAndRoute.test.tsx` (Jest + React Testing Library) kiểm chứng `AuthContext` hydrate từ `/auth/me` khi mount và `ProtectedRoute` redirect `/login` khi chưa đăng nhập, chặn sai `allowedRoles`, render children khi hợp lệ. Chạy `npm audit --audit-level=high` trên cả `server/` và `frontend/` để phân loại reachability (xử lý các lỗi runtime trực tiếp nếu có, ghi rõ deferral với transitive dev/build-time deps của CRA).

**Acceptance criteria:**
- [x] `frontend`: `npm test -- --watchAll=false` pass 100%.
- [x] Kết quả `npm audit` của cả `server/` và `frontend/` được rà soát rõ ràng.

**Verification:**
- [x] `frontend`: `npm test -- --watchAll=false`.
- [x] `server` & `frontend`: `npm audit --audit-level=high`.

**Dependencies:** Checkpoint P2-Hardening

**Files likely touched:**
- `frontend/src/__tests__/AuthAndRoute.test.tsx`

**Estimated scope:** Small (1–2 files)

---

### Task 18: Tạo `.env.example`, cập nhật `README.md`, Swagger & 3 ADRs
- [x] **Trạng thái:** Done

**Description:** Tạo `server/.env.example` và `frontend/.env.example`. Cập nhật `server/src/config/swagger.ts` khớp 7 module + cookie/Bearer auth + pagination. Viết lại `README.md` sạch sẽ, đúng thực tế (Quick Start, Commands, Architecture, Env, API overview, liên kết ADRs). Tạo 3 ADR ngắn gọn trong `docs/decisions/`: `001-mongodb-mongoose.md`, `002-cookie-jwt-auth.md`, `003-antd-tailwind-ui.md`.

**Acceptance criteria:**
- [x] `README.md` không còn lỗi markdown, thông tin lệnh/cấu trúc/tài khoản seed khớp 100% mã nguồn.
- [x] Có đầy đủ `.env.example` cho cả `server/` và `frontend/`.
- [x] Có 3 file ADR trong `docs/decisions/` giải thích rõ Context / Decision / Alternatives / Consequences.

**Verification:**
- [x] `server`: `npm run typecheck` & `npm test`.
- [x] `frontend`: `npm run typecheck`, `npm test -- --watchAll=false`, `npm run build`.

**Dependencies:** Checkpoint P2-Hardening

**Files likely touched:**
- `server/.env.example`
- `frontend/.env.example`
- `server/src/config/swagger.ts`
- `README.md`
- `docs/decisions/001-mongodb-mongoose.md`, `002-cookie-jwt-auth.md`, `003-antd-tailwind-ui.md`

**Estimated scope:** Medium (7 small doc/config files)

---

### Checkpoint P2 (Final — Definition of Done)
- [x] `server`: `npm run typecheck` pass, `npm test` pass 100%.
- [x] `frontend`: `npm run typecheck` pass, `npm test -- --watchAll=false` pass 100%, `npm run build` pass.
- [x] `npm audit` đã rà soát không còn lỗ hổng Critical/High reachable chưa xử lý.
- [x] Toàn bộ Success Criteria trong [SPEC.md](../SPEC.md) được đánh dấu hoàn thành.
