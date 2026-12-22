# Spec: StudentManagement System Remediation — V1

- **Intent nguồn:** [docs/intent/system-remediation.md](docs/intent/system-remediation.md)
- **Commit mốc:** `4ec795b`
- **Trạng thái:** Implemented & Verified (2026-12-22)

---

## 1. Objective

Khôi phục, vá các lỗ hổng bảo mật nghiêm trọng, đồng bộ contract FE–BE, cắt bỏ mã nguồn/dependency dư thừa (`ponytail`), bổ sung lớp bảo vệ API, bộ kiểm thử nền và tài liệu chính xác cho hệ thống **StudentManagement** qua 3 giai đoạn **P0 → P1 → P2**.

### Người dùng mục tiêu
- **`admin`**: Quản trị người dùng (`users`), giáo viên (`teachers`), lớp học (`classes`), sinh viên (`students`), xem điểm (`grades`) và tổng quan hệ thống.
- **`teacher`**: Quản lý lớp học, sinh viên, nhập/cập nhật/xóa điểm (`grades`) và xem hồ sơ cá nhân.

### Giả định đang áp dụng (Assumptions)
1. Ứng dụng chạy đơn tiến trình (single-instance Express), nên in-memory store của `express-rate-limit` đáp ứng tốt cho V1.
2. Môi trường triển khai local/staging dùng HTTP (`secure` cookie bật tự động khi `NODE_ENV === "production"`).
3. `Student.class` giữ kiểu `String` để tương thích với `StudentForm`/`StudentList` hiện hữu và không phải migration dữ liệu phá vỡ; quan hệ ghi danh chính thức dùng `Class.students` (`ObjectId[]`).
4. Pagination giữ tương thích tối giản theo một envelope thống nhất `{ data, pagination: { total, page, limit, pages } }` cho tất cả list endpoints.

---

## 2. Tech Stack

| Lớp | Giữ nguyên / Chuẩn hóa | Thêm mới (tối thiểu) | Gỡ bỏ |
|---|---|---|---|
| **Backend (`server/`)** | Node.js, Express 5.1, TypeScript 5.8, Mongoose 8.13, `bcryptjs`, `jsonwebtoken`, `cors`, `dotenv`, `nodemailer`, `swagger-jsdoc`, `swagger-ui-express`, `@faker-js/faker` | `zod` (validation), `cookie-parser` + `@types/cookie-parser` (httpOnly JWT cookie), `helmet` (security headers), `express-rate-limit` (rate limit), `jest` + `ts-jest` + `supertest` + `@types/jest` + `@types/supertest` (devDependencies) | `@prisma/client`, `bcrypt`, `firebase-admin`, `morgan`, `express-list-endpoints`, `chalk` |
| **Frontend (`frontend/`)** | React 18.2, TypeScript 4.9, Create React App (`react-scripts` 5), React Router 6, TanStack Query 5, Axios, Ant Design 5, `@ant-design/charts`, Tailwind CSS 3, `lucide-react`, `framer-motion` | Không thêm dependency mới (dùng Jest + React Testing Library đã có sẵn) | `@radix-ui/react-dialog`, `@radix-ui/react-dropdown-menu`, `@radix-ui/react-label`, `@radix-ui/react-toast`, `@radix-ui/react-tooltip`, `@radix-ui/themes`, `@craco/craco`, `class-variance-authority`, `clsx`, `tailwind-merge`, `react-hook-form`, `@hookform/resolvers`, `zod` (nếu không còn file FE nào import sau khi dọn `components/ui/`) |

---

## 3. Commands

### Backend (`server/`)
```powershell
# Cài đặt
npm install

# Phát triển
npm run dev

# Kiểm tra kiểu TypeScript
npm run typecheck          # tsc --noEmit

# Build kiểm tra biên dịch
npm run build              # tsc --noEmit

# Chạy kiểm thử nền (độc lập, không cần MongoDB ngoài)
npm test                   # jest --runInBand

# Kiểm tra lỗ hổng dependency
npm audit --audit-level=high

# Seed dữ liệu (khi có MongoDB cục bộ)
npm run seed
npm run seed:admin
```

### Frontend (`frontend/`)
```powershell
# Cài đặt
npm install

# Phát triển
npm start

# Kiểm tra kiểu TypeScript
npm run typecheck          # tsc --noEmit

# Production build
npm run build

# Chạy kiểm thử nền (non-interactive)
npm test -- --watchAll=false

# Kiểm tra lỗ hổng dependency
npm audit --audit-level=high
```

---

## 4. Project Structure (Mục tiêu sau P1)

```text
StudentManagement/
├── docs/
│   ├── intent/
│   │   └── system-remediation.md
│   └── decisions/                 # ADRs (001-mongodb, 002-cookie-jwt-auth, 003-antd-tailwind-ui)
├── SPEC.md
├── tasks/                         # plan.md & todo.md (tạo sau khi duyệt SPEC)
├── README.md
├── server/
│   ├── .env.example
│   ├── jest.config.ts
│   ├── package.json
│   └── src/
│       ├── app.ts                 # Khởi tạo Express app thuần (tách khỏi listen để Supertest import)
│       ├── index.ts               # Kết nối MongoDB + app.listen(PORT)
│       ├── config/
│       │   ├── env.ts             # Validate & export env vars bắt buộc (fail fast khi thiếu JWT_SECRET)
│       │   └── swagger.ts
│       ├── middlewares/
│       │   ├── auth.middleware.ts # Duy nhất: authenticateJWT (cookie + Bearer) & authorizeRole
│       │   ├── validate.middleware.ts # Wrapper Zod cho body/query/params (trả 422)
│       │   ├── error.middleware.ts    # Global error handler (ẩn stack trace, chuẩn hóa lỗi Mongoose/Zod)
│       │   └── logger.middleware.ts   # Log method/path/status/duration — KHÔNG log headers/body nhạy cảm
│       ├── validators/            # Zod schemas theo từng module (auth, user, student, class, teacher, grade, password)
│       ├── models/                # user, student, teacher, class, grade
│       ├── controllers/           # auth, user, student, class, teacher, grade, password
│       ├── routes/                # auth, user, student, class, teacher, grade, password
│       ├── utils/
│       │   ├── email.utils.ts
│       │   └── pagination.ts      # Helper parse page/limit + escapeRegex
│       ├── seed/                  # index, admin, user, teacher, student, class, grade
│       └── __tests__/             # Unit + Supertest integration tests (không cần MongoDB ngoài)
└── frontend/
    ├── .env.example
    ├── package.json
    └── src/
        ├── App.tsx
        ├── config.ts
        ├── context/
        │   ├── AuthContext.tsx    # Hydrate từ GET /auth/me + loading state + login/logout
        │   └── ThemeContext.tsx
        ├── components/
        │   ├── ErrorBoundary.tsx
        │   ├── Loading.tsx
        │   ├── ProtectedRoute.tsx # Guard duy nhất (hỗ trợ allowedRoles + loading)
        │   ├── charts/GradeDistributionChart.tsx
        │   └── layout/            # Header, Sidebar (menu phẳng theo role), Layout (dùng <Outlet />)
        ├── pages/
        │   ├── auth/              # Login, Register, ResetPassword (luồng token)
        │   ├── dashboard/         # Dashboard chung (widget theo role)
        │   ├── management/
        │   │   ├── users/         # UserManagement, UserForm
        │   │   ├── students/      # StudentList, StudentForm
        │   │   ├── classes/       # ClassList, ClassForm, ClassStudents
        │   │   ├── teachers/      # TeacherList, TeacherForm
        │   │   └── grades/        # GradeManagement
        │   ├── profile/           # Profile
        │   └── NotFound.tsx
        ├── routes/
        │   └── index.tsx          # Cây route phẳng duy nhất
        ├── services/              # axiosInstance (withCredentials), authService/userService, studentService, classService, teacherService, gradeService
        ├── types/                 # user, student, class, teacher, grade
        └── __tests__/             # Smoke tests cho AuthContext & ProtectedRoute
```

*(Lưu ý: `server/src/app.ts` được tái sử dụng làm factory/instance Express sạch cho cả `index.ts` và Supertest — không còn là file dead code tách biệt.)*

---

## 5. API Contracts, Bảo mật & Sửa lỗi Logic

### 5.1. Chính sách Auth & Session
- Cookie tên `access_token`: `httpOnly: true`, `sameSite: "lax"`, `secure: process.env.NODE_ENV === "production"`, `maxAge: 60 * 60 * 1000` (1 giờ).
- `POST /auth/login`: Xác thực email/password + status `active`, set cookie `access_token`, trả `{ token, user }` (không có `password` và `resetPasswordToken`).
- `POST /auth/register`: Bỏ qua hoàn toàn `req.body.role` và `req.body.status`; server **khóa cứng** `role: "teacher"`, `status: "active"`; hash password bằng `bcryptjs` (cost ≥ 10); set cookie và trả `201 { token, user }`.
- `POST /auth/logout`: Xóa cookie `access_token` và trả `200 { message }`.
- `GET /auth/me`: Yêu cầu `authenticateJWT`, trả user hiện tại (`-password -resetPasswordToken -resetPasswordExpires`).
- `authenticateJWT`: Ưu tiên đọc `req.cookies?.access_token`, fallback `Authorization: Bearer <token>`. Nếu thiếu `JWT_SECRET` trong env thì server fail-fast khi khởi động (không fallback chuỗi cứng).

### 5.2. Ma trận Endpoint & RBAC (7 Module)

| Module | Endpoint | Quyền | Ghi chú hợp đồng |
|---|---|---|---|
| **Auth** | `POST /auth/login`, `POST /auth/register`, `POST /auth/logout` | Public | Rate limit (10 req / 15 phút cho login/register) |
| **Auth** | `GET /auth/me`, `PATCH /auth/me`, `POST /auth/change-password` | `admin`, `teacher` | Hydrate phiên FE khi reload; tự cập nhật `name` và đổi mật khẩu trên `/profile` |
| **Password** | `POST /password/forgot`, `GET /password/verify/:token`, `POST /password/reset` | Public | Rate limit (10 req / 15 phút); trả thông báo chung ở `/forgot` để tránh user enumeration |
| **Users** | `GET/POST /users`, `GET/PUT/DELETE /users/:id` | `admin` | Pagination ở `GET /users`; validate Zod; không trả `password` |
| **Students** | `GET/POST /students`, `GET/PUT/DELETE /students/:id` | `admin`, `teacher` | Pagination + escape `$regex`; `PUT` cập nhật đủ `name`, `mssv`, `email`, `dob`, `class`, `phone`, `address`, `status` |
| **Classes** | `GET /classes`, `GET /classes/:id`, `GET /classes/:id/students`, `GET /classes/:id/stats` | `admin`, `teacher` | **Đưa vào sau `authenticateJWT`**; pagination ở `GET /classes` |
| **Classes** | `POST /classes`, `PUT /classes/:id`, `POST /classes/:id/students`, `DELETE /classes/:id/students/:studentId` | `admin`, `teacher` | Cho phép xóa sinh viên theo `:studentId` param (khớp FE); `create` dùng `req.user.id`; allowlist fields (không spread `...req.body`) |
| **Classes** | `DELETE /classes/:id` | `admin` | — |
| **Teachers** | `GET /teachers`, `GET /teachers/:id`, `GET /teachers/:id/classes`, `GET /teachers/:id/stats`, `POST /teachers/:id/rating` | `admin`, `teacher` | Sửa search theo `user.name` (lookup user IDs trước khi query `Teacher`); sửa `calculateAverageRating()` & virtual `fullName` |
| **Teachers** | `POST /teachers`, `PUT /teachers/:id`, `DELETE /teachers/:id`, `PUT /teachers/:id/status`, `POST /teachers/:id/classes`, `DELETE /teachers/:id/classes/:classId` | `admin` | **Hash password** trong `createTeacher`; allowlist fields ở `updateTeacher` |
| **Grades** | `GET /grades/class/:classId`, `GET /grades/class/:classId/statistics`, `GET /grades/student/:studentId/class/:classId` | `admin`, `teacher` | Mount tại `/grades` (thống nhất với các prefix khác không có `/api`) |
| **Grades** | `POST /grades`, `DELETE /grades/student/:studentId/class/:classId` | `admin`, `teacher` | Tính & lưu `finalGrade` chính xác (dùng document `.save()` hoặc tính trực tiếp trước khi upsert); FE `GradeManagement` dùng `gradeService` gọi `/grades/*` |

### 5.3. Cây Route Phẳng Frontend
- Public: `/login`, `/register`, `/reset-password`, `/reset-password/:token`
- Protected (trong `<Layout />` có `<Outlet />`):
  - `/dashboard` (`admin`, `teacher`) — `/` redirect về `/dashboard`
  - `/students`, `/students/create`, `/students/edit/:id` (`admin`, `teacher`)
  - `/classes`, `/classes/create`, `/classes/edit/:id`, `/classes/:id/students` (`admin`, `teacher`)
  - `/teachers`, `/teachers/create`, `/teachers/edit/:id` (`admin` cho create/edit; `admin`, `teacher` cho list)
  - `/grades` (`admin`, `teacher`)
  - `/users`, `/users/create`, `/users/edit/:id` (`admin`)
  - `/profile` (`admin`, `teacher`)
- Fallback: `*` → `NotFound`

### 5.4. Các lỗi Logic phải sửa trong P1
1. `class.controller.ts`: `removeStudent` dùng `req.params.studentId` với route `DELETE /classes/:id/students/:studentId`; `create` lấy `req.user?.id`.
2. `grade.controller.ts`: Tính `finalGrade` đúng công thức trọng số (tránh lỗi `findOneAndUpdate` bỏ qua `pre('save')`) và sort kết quả theo `studentId.name` sau populate.
3. `teacher.model.ts`: `calculateAverageRating()` trả về `this.rating` (vì `addRating()` đã lưu giá trị trung bình), không chia lại cho `totalRatings`; `fullName` virtual trả về `(this.user as any)?.name || ""`.
4. `teacher.controller.ts`: Khi có query `search`, tìm `User` khớp `name` (đã escape regex) trước rồi đưa `user: { $in: matchedUserIds }` vào `$or`.
5. `student.controller.ts`: `updateStudent` cập nhật đầy đủ các trường trong schema allowlist (`name`, `mssv`, `email`, `dob`, `class`, `phone`, `address`, `status`).
6. `user.model.ts`: Đổi `resetPasswordExpires` default từ `new Date()` sang `undefined` (không đặt mặc định thời điểm khởi động).
7. `server/src/seed/admin.seed.ts`: Dùng mật khẩu hợp lệ từ `process.env.SEED_ADMIN_PASSWORD || "Admin@123"` (tối thiểu 6 ký tự) và có trường bắt buộc `name: "Administrator"`.

---

## 6. Code Style

- TypeScript strict boundary tại middleware validate; không `console.log` token, header hay payload nhạy cảm; mọi controller dùng `next(error)` để đổ về `error.middleware.ts`.
- Ví dụ chuẩn cho một route handler + validator:

```ts
// server/src/middlewares/validate.middleware.ts
import { Request, Response, NextFunction } from "express";
import { ZodSchema } from "zod";

export const validate =
  (schema: ZodSchema, target: "body" | "query" | "params" = "body") =>
  (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req[target]);
    if (!result.success) {
      res.status(422).json({
        message: "Dữ liệu không hợp lệ",
        errors: result.error.flatten().fieldErrors,
      });
      return;
    }
    req[target] = result.data;
    next();
  };
```

---

## 7. Testing Strategy

- **Backend (`server/src/__tests__/`):** Jest + `ts-jest` + Supertest import trực tiếp `app` từ `src/app.ts`, mock Mongoose models (không cần MongoDB chạy ngoài để đảm bảo chạy độc lập nhanh và ổn định):
  - `auth.test.ts`: Register khóa cứng `role: "teacher"` dù gửi `role: "admin"`; Login set `httpOnly` cookie & không rò password; Logout xóa cookie; `/auth/me` trả 401 khi không có token và 200 khi có cookie hoặc Bearer.
  - `rbac-and-validation.test.ts`: 4 route `GET /classes*` trả 401 khi chưa đăng nhập; `/users` trả 403 với `teacher`; Zod trả 422 khi payload sai; rate limiter chặn sau ngưỡng thử sai.
  - `domain-logic.test.ts`: `createTeacher` hash password bằng bcrypt; `removeStudent` xóa đúng `studentId`; `createOrUpdateGrade` tính và lưu đúng `finalGrade`; `teacher.addRating` + `calculateAverageRating` không chia đôi.
- **Frontend (`frontend/src/__tests__/`):** Jest + React Testing Library (sẵn có trong CRA):
  - `AuthAndRoute.test.tsx`: `AuthContext` hydrate từ `/auth/me` khi mount; `ProtectedRoute` redirect `/login` khi chưa đăng nhập, chặn sai `allowedRoles`, và render children khi hợp lệ.

---

## 8. Boundaries

- **Always:**
  - Chạy `typecheck`, `test`, và `build` sau mỗi chặng (P0, P1, P2) trước khi chuyển tiếp.
  - Validate toàn bộ input bên ngoài bằng Zod tại route boundary; escape regex trước khi truyền vào MongoDB `$regex`.
  - Xóa code chết dứt khoát thay vì comment lại.
- **Ask First:**
  - Thay đổi schema dữ liệu gây breaking migration (ví dụ đổi `Student.class` từ `String` sang `ObjectId`).
  - Thêm bất kỳ dependency mới nào ngoài danh sách đã liệt kê ở Mục 2.
  - Thay đổi quyền truy cập của vai trò `teacher` khác với bảng RBAC ở Mục 5.2.
- **Never:**
  - Không commit `.env`, secret key, hoặc `serviceAccountKey.json`.
  - Không log `req.headers`, `Authorization`, `cookie`, JWT token hoặc mật khẩu.
  - Không dùng `npm audit fix --force` tự động mà không kiểm tra changelog/build.
  - Không bỏ qua hay xóa test đang fail để đạt xanh.

---

## 9. Success Criteria

- [x] **P0:** Không thể tự đăng ký `admin`; tạo `teacher` lưu password đã hash; 4 route `GET /classes*` trả `401` khi không có auth; không còn log token/headers; Frontend dùng `httpOnly` cookie + `/auth/me` khi reload; `/grades` và `/password` được mount; Frontend build thành công với `<Outlet />` và `ProtectedRoute` duy nhất.
- [x] **P1:** Sửa xong toàn bộ 7 bug logic (Mục 5.4); khớp contract FE–BE cho cả 7 module; xóa xong Prisma, `firebase-admin`, `bcrypt` trùng, `@radix-ui/*`, các page/guard/middleware/toast trùng lặp; 1 cây route phẳng hoạt động đồng nhất với `Sidebar` và `Login`.
- [x] **P2:** Zod validation, `helmet`, rate limiting, CORS `FRONTEND_URL` + `credentials: true`, pagination có hiệu lực; `server` và `frontend` đều pass `npm run typecheck`, `npm test`, và `frontend` pass `npm run build`; `npm audit` đã được rà soát không còn Critical/High reachable chưa xử lý; `.env.example`, `README.md`, Swagger và `docs/decisions/` (3 ADRs) khớp mã nguồn.

---

## 10. Out of Scope (Deferred — V2 Backlog)

- **Chuyển Frontend từ Create React App sang Vite:** Hoãn sang V2 để tránh trộn nâng cấp build toolchain với remediation bảo mật/contract.
- **Các tính năng FE chưa từng có backend** (`soft-delete/restore`, `bulk delete`, `import/export` Excel/CSV, gửi thông báo lớp, `activity logs`, xác thực email): Cắt khỏi service FE ở V1; nếu cần sẽ thiết kế spec riêng ở V2.
- **Đổi `Student.class` sang `ObjectId` ref:** Hoãn để giữ tương thích schema tối giản ở V1.
- **Hạ tầng production (Redis rate-limit store, Docker, CI/CD, E2E Playwright):** Ngoài phạm vi V1.

---

## 11. Resolved Decisions (Từ Open Questions — Đã duyệt)

1. **Teacher UI:** Tạo mới `pages/management/teachers/list/TeacherList.tsx` (bảng Ant Design chuẩn CRUD) và hoàn thiện `pages/management/teachers/forms/TeacherForm.tsx` khớp payload `POST/PUT /teachers` (gồm password khi tạo mới, chuyên môn, môn học).
2. **Profile Self-Service:** Bổ sung `PATCH /auth/me` (cập nhật `name`) và `POST /auth/change-password` (đổi mật khẩu xác thực mật khẩu cũ) để trang `/profile` hoạt động hoàn chỉnh.
