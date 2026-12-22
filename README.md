# StudentManagement

Ứng dụng web quản lý sinh viên theo mô hình Client–Server (React 18 + Vite 6 + TypeScript 5.8 + Ant Design 5 / Tailwind CSS và Node.js + Express 5 + MongoDB / Mongoose 9), hỗ trợ phân quyền `admin`, `teacher` và `student` trên 9 module cốt lõi: **Auth**, **Users**, **Students**, **Classes (Ghi danh & chặn trùng lịch)**, **Teachers**, **Grades**, **Attendance (Điểm danh & cảnh báo vắng ≥ 20%)**, **Student Portal** và **Password Reset**.

## Yêu cầu hệ thống

- Node.js >= 20 (khuyến nghị Node 22 LTS)
- MongoDB >= 6 (chạy cục bộ, Docker hoặc MongoDB Atlas)
- Hoặc Docker Desktop để chạy trọn bộ với `docker compose`

## Quick Start (Docker Compose — 1 lệnh)

```bash
docker compose up --build
```
- Frontend (Nginx): `http://localhost:3000`
- Backend API: `http://localhost:5000` (Swagger: `http://localhost:5000/api-docs`)
- MongoDB 7: `localhost:27017`

## Quick Start (Phát triển cục bộ)

1. **Clone và cấu hình môi trường**
   ```bash
   cp server/.env.example server/.env
   cp frontend/.env.example frontend/.env
   ```
   Cập nhật tối thiểu `MONGODB_URI` và `JWT_SECRET` trong `server/.env`, và `VITE_API_URL` trong `frontend/.env`.

2. **Cài đặt dependencies**
   ```bash
   cd server && npm install
   cd ../frontend && npm install
   ```

3. **Khởi tạo dữ liệu mẫu (tùy chọn)**
   ```bash
   cd server
   npm run seed:admin   # Tạo tài khoản admin (mặc định: admin@studentmanagement.com / Admin@123 hoặc theo SEED_ADMIN_*)
   npm run seed         # Tạo dữ liệu mẫu đầy đủ (users, teachers, students, classes, grades, attendance)
   ```

4. **Chạy ứng dụng**
   ```bash
   # Terminal 1 — Backend (http://localhost:5000, Swagger: http://localhost:5000/api-docs)
   cd server && npm run dev

   # Terminal 2 — Frontend Vite dev server (http://localhost:3000)
   cd frontend && npm run dev
   ```

## Commands

### Backend (`server/`)
| Lệnh | Mô tả |
|---|---|
| `npm run dev` | Khởi chạy server phát triển với `nodemon` |
| `npm run typecheck` | Kiểm tra kiểu TypeScript (`tsc --noEmit`) |
| `npm run build` | Biên dịch TypeScript ra `dist/` (`tsc`) |
| `npm start` | Chạy bản build production (`node dist/index.js`) |
| `npm test` | Chạy bộ test Jest + Supertest (độc lập, không cần MongoDB ngoài) |
| `npm run seed` | Nạp dữ liệu mẫu toàn hệ thống |
| `npm run seed:admin` | Tạo tài khoản quản trị viên ban đầu |

### Frontend (`frontend/`)
| Lệnh | Mô tả |
|---|---|
| `npm run dev` (hoặc `npm start`) | Khởi chạy Vite dev server ở cổng `3000` |
| `npm run typecheck` | Kiểm tra kiểu TypeScript (`tsc --noEmit`) |
| `npm run build` | Build production bundle ra `dist/` (có route-level code splitting với `React.lazy`) |
| `npm run preview` | Xem trước bản build production cục bộ |
| `npm test` | Chạy bộ test Vitest + React Testing Library |

## CI/CD & Docker

- **GitHub Actions CI (`.github/workflows/ci.yml`):** Tự động chạy `npm ci`, `typecheck`, `test` và `build` cho cả `server/` và `frontend/` trên mỗi `push` / `pull_request` vào `master` / `main`.
- **Docker Compose (`docker-compose.yml`):** Đóng gói MongoDB 7 + Backend (`server/Dockerfile`) + Frontend Nginx (`frontend/Dockerfile`, `frontend/nginx.conf`).

## Kiến trúc & Cấu trúc Dự án

```text
StudentManagement/
├── docs/
│   ├── intent/system-remediation.md   # Bản chốt phạm vi chuẩn hóa hệ thống
│   └── decisions/                     # Architecture Decision Records (ADRs)
├── SPEC.md                            # Đặc tả kỹ thuật V1
├── tasks/                             # Kế hoạch & danh sách task (plan.md, todo.md)
├── server/
│   ├── .env.example
│   └── src/
│       ├── app.ts                     # Express app thuần (dùng cho index.ts & Supertest)
│       ├── index.ts                   # Kết nối MongoDB & khởi động HTTP server
│       ├── config/                    # env fail-fast, swagger
│       ├── middlewares/               # auth (cookie+Bearer), validate (Zod), error, logger
│       ├── validators/                # Zod schemas tại API boundary
│       ├── models/                    # User, Student, Teacher, Class, Grade
│       ├── controllers/               # Logic xử lý nghiệp vụ
│       ├── routes/                    # /auth, /users, /students, /classes, /teachers, /grades, /password
│       ├── utils/                     # email, pagination & escapeRegex
│       └── __tests__/                 # Jest + Supertest test suite
└── frontend/
    ├── .env.example
    └── src/
        ├── context/                   # AuthContext (hydrate /auth/me), ThemeContext
        ├── components/                # Layout (<Outlet />), Header, Sidebar, ProtectedRoute
        ├── pages/                     # auth, dashboard, management (users/students/classes/teachers/grades), profile
        ├── routes/index.tsx           # Cây route phẳng theo tài nguyên
        ├── services/                  # axiosInstance (withCredentials), services cho 7 module
        └── __tests__/                 # Smoke tests Auth & ProtectedRoute
```

## Tổng quan API

- **Auth & Self-Service:** `POST /auth/login`, `POST /auth/register` (luôn gán `role: "teacher"`), `POST /auth/logout`, `GET /auth/me`, `PATCH /auth/me`, `POST /auth/change-password`
- **Password Reset:** `POST /password/forgot`, `GET /password/verify/:token`, `POST /password/reset`
- **Resources (có xác thực JWT & pagination `{ data, pagination }`):** `/users` (admin), `/students` (admin/teacher + `POST /students/:id/account`), `/classes` (admin/teacher, xóa chỉ admin, ghi danh & gỡ sinh viên có kiểm tra trùng lịch & ownership), `/teachers` (đọc cho admin/teacher, ghi/xóa chỉ admin), `/grades` (admin/teacher), `/attendance` (admin mọi lớp, teacher chỉ lớp phụ trách)
- **Student Portal (`role: "student"` — chặn IDOR theo `req.user.id`):** `GET /student-portal/summary`, `/schedule`, `/grades`, `/attendance`
- **Tài liệu tương tác:** `http://localhost:5000/api-docs`

## Tài khoản mẫu sau khi chạy `npm run seed`

| Vai trò | Email | Mật khẩu |
|---|---|---|
| Admin | `admin@example.com` | `admin123` |
| Teacher | `john.smith@example.com` / `jane.doe@example.com` / `robert.johnson@example.com` | `teacher123` |
| Student | `student1@example.com` / `student2@example.com` / `student3@example.com` | `student123` |

## Architecture Decision Records (ADRs)

- [ADR-001: Chuẩn hóa MongoDB & Mongoose, gỡ bỏ Prisma thừa](docs/decisions/001-mongodb-mongoose.md)
- [ADR-002: Xác thực bằng HttpOnly Cookie kết hợp Bearer Fallback](docs/decisions/002-cookie-jwt-auth.md)
- [ADR-003: Thống nhất giao diện với Ant Design 5 & Tailwind CSS](docs/decisions/003-antd-tailwind-ui.md)
