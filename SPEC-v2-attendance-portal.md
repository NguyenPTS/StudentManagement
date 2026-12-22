# Spec Delta: V2 — Class Enrollment UI, Session Attendance & Student Portal

Status: implemented

- **Base Spec:** [SPEC.md](SPEC.md)
- **Source Intent:** [docs/intent/v2-attendance-portal.md](docs/intent/v2-attendance-portal.md)

---

## Objective

Bổ sung vòng đời học tập đầy đủ cho **StudentManagement** trên nền V1:
1. Cấp và liên kết tài khoản đăng nhập `student` với hồ sơ `Student` an toàn (`Student.user`).
2. Nâng cấp quy trình ghi danh sinh viên vào lớp (kiểm tra tồn tại, sĩ số, **chặn trùng lịch học**, ownership giáo viên) kèm UI quản lý sinh viên trong lớp.
3. Xây dựng module Điểm danh theo buổi học (`Attendance`) có thống kê chuyên cần, cảnh báo vắng `>= 20%`, và đồng bộ vào `GET /classes/:id/stats`.
4. Xây dựng **Student Portal** (4 màn hình độc lập + `/profile`) cho phép sinh viên xem lịch học tuần, bảng điểm + GPA và lịch sử điểm danh của **chính mình** (chặn tuyệt đối IDOR).

---

## Current Behavior

Theo [SPEC.md](SPEC.md):
- `User.role` chỉ có `"admin" | "teacher"`; `Student` không có trường liên kết tới `User`.
- `POST /classes/:id/students` và `DELETE /classes/:id/students/:studentId` chỉ kiểm tra sĩ số & trùng lớp (chưa kiểm tra tồn tại sinh viên, chưa chặn trùng lịch học, chưa kiểm tra giáo viên phụ trách); trang `/classes/:id/students` chỉ hiển thị bảng đọc mà không có nút thêm/gỡ.
- Chưa có model/API/UI điểm danh; `GET /classes/:id/stats` đọc `student.attendance` không tồn tại trên schema nên `attendanceRate` luôn bằng `0`.
- Không có cổng đăng nhập hay màn hình nào cho vai trò `student`.

---

## New Behavior

### 1. Data Models
- **`User` (`server/src/models/user.model.ts`)**: `Role = "admin" | "teacher" | "student"`. `POST /auth/register` công khai vẫn khóa cứng `role: "teacher"`.
- **`Student` (`server/src/models/student.model.ts`)**: Thêm `user?: ObjectId` (`ref: "User"`, `unique: true`, `sparse: true`).
- **`Attendance` (`server/src/models/attendance.model.ts`)**:
  ```ts
  {
    classId: ObjectId (ref: "Class", required),
    date: string ("YYYY-MM-DD", required),
    markedBy: ObjectId (ref: "User", required),
    records: [{
      studentId: ObjectId (ref: "Student", required),
      status: "present" | "late" | "absent" | "excused",
      note?: string (max 200)
    }]
  }
  ```
  Unique compound index `{ classId: 1, date: 1 }`.

### 2. Quy tắc Nghiệp vụ & Bảo mật (Ownership / IDOR)
- **Cấp tài khoản sinh viên:**
  - `POST /students/:id/account` (`admin`, `teacher`): Nhận `{ password }` (min 6 ký tự), tạo `User` với `name = student.name`, `email = student.email`, `role = "student"`, `status = "active"`, gán `student.user = user._id` (trả `409` nếu sinh viên đã có tài khoản hoặc email đã tồn tại trên `User`).
  - `POST /students` hỗ trợ tùy chọn `accountPassword?: string` để tạo luôn tài khoản `student` khi thêm sinh viên mới.
- **Quyền sở hữu lớp (Class Ownership):**
  - `admin` được ghi danh/gỡ sinh viên & điểm danh mọi lớp.
  - `teacher` chỉ được ghi danh/gỡ sinh viên & điểm danh lớp có `classDoc.teacher.toString() === req.user.id` (ngược lại trả `403`).
- **Chặn trùng lịch khi ghi danh (`POST /classes/:id/students`):**
  - Kiểm tra `Student.exists({ _id: studentId })` (404 nếu không tồn tại).
  - Kiểm tra trùng lớp (`400`) và sĩ số `students.length >= maxStudents` (`400`).
  - Truy vấn mọi lớp `status: "active"` khác cùng `academicYear` và `semester` mà `students: studentId`. So sánh từng cặp slot `(dayOfWeek, startTime, endTime)` — nếu cùng `dayOfWeek` và `startA < endB && startB < endA` (đổi `HH:mm` sang phút), từ chối với `409` và tên/mã lớp bị trùng.
- **Tính chuyên cần & Cảnh báo:**
  - Tổng buổi tính chuyên cần = số buổi sinh viên có record trong lớp.
  - Tỷ lệ có mặt (`attendanceRate`) = `((present + late) / totalSessions) * 100` (làm tròn 2 chữ số; `0` nếu chưa có buổi nào).
  - Tỷ lệ vắng không phép (`absentRate`) = `(absent / totalSessions) * 100`.
  - Cờ cảnh báo (`warning`): `totalSessions > 0 && absentRate >= 20`.
  - `GET /classes/:id/stats` tính `averageScore` từ `Grade` thật của lớp và `attendanceRate` từ `Attendance` thật của lớp.

### 3. API Endpoints mới / cập nhật
| Method & Path | Role | Mô tả |
|---|---|---|
| `POST /students/:id/account` | `admin`, `teacher` | Cấp tài khoản đăng nhập `student` cho sinh viên chưa có `user` |
| `POST /classes/:id/students` | `admin`, `teacher` (owner) | Thêm sinh viên (check tồn tại, sĩ số, trùng lịch `409`) |
| `DELETE /classes/:id/students/:studentId` | `admin`, `teacher` (owner) | Gỡ sinh viên khỏi lớp |
| `GET /attendance/class/:classId` | `admin`, `teacher` | Danh sách các buổi điểm danh của lớp (mới nhất trước; hỗ trợ `?date=YYYY-MM-DD`) |
| `POST /attendance/class/:classId` | `admin`, `teacher` (owner) | Lưu/cập nhật (upsert) điểm danh cho ngày `date` của lớp |
| `GET /attendance/class/:classId/summary` | `admin`, `teacher` | Thống kê chuyên cần từng sinh viên trong lớp (`present`, `late`, `absent`, `excused`, `attendanceRate`, `absentRate`, `warning`) |
| `GET /student-portal/summary` | `student` | Thông tin sinh viên, số lớp đang học, GPA trung bình, tỷ lệ chuyên cần tổng & danh sách lớp có cảnh báo vắng |
| `GET /student-portal/schedule` | `student` | Danh sách lớp `active` đang học (kèm tên giáo viên & `schedule`) + lịch tuần đã sắp xếp theo thứ/giờ |
| `GET /student-portal/grades` | `student` | Danh sách điểm chi tiết từng lớp (`assignments`, `finalGrade`) + GPA tích lũy |
| `GET /student-portal/attendance` | `student` | Tổng hợp chuyên cần từng lớp (kèm cảnh báo `>= 20%`) + chi tiết lịch sử từng buổi học |

*(Mọi route quản trị `/users`, `/students`, `/classes`, `/teachers`, `/grades`, `/attendance` đều chặn `student` với HTTP `403`.)*

### 4. Frontend Routes & UI
- `Login.tsx`: Điều hướng `role === "student"` → `/portal`; `admin`/`teacher` → `/dashboard`.
- `ProtectedRoute.tsx`: Nếu `role` không được phép, redirect `student` → `/portal`, còn lại → `/dashboard`.
- `Sidebar.tsx`: Menu riêng cho `student` gồm 4 mục (`/portal`, `/my-schedule`, `/my-grades`, `/my-attendance`).
- **Admin/Teacher UI mới & cập nhật:**
  - `/classes/:id/students`: Hiển thị sĩ số `hiện tại / maxStudents`, nút **Thêm sinh viên** (Modal chọn sinh viên chưa có trong lớp, báo lỗi rõ khi trùng lịch), nút **Gỡ khỏi lớp**, nút **Điểm danh lớp**.
  - `/classes/:id/attendance`: Chọn ngày (`DatePicker`), bảng điểm danh nhanh toàn lớp (Radio/Select 4 trạng thái + ghi chú + nút "Có mặt tất cả"), tab **Lịch sử & Cảnh báo chuyên cần** hiển thị `Tag` cảnh báo đỏ khi vắng `>= 20%`.
  - `StudentList.tsx` / `StudentForm.tsx`: Hiển thị trạng thái tài khoản (`Đã cấp` / `Chưa cấp`), modal **Cấp tài khoản** (`POST /students/:id/account`) và ô tùy chọn tạo mật khẩu khi thêm sinh viên mới.
- **Student Portal UI (4 màn hình):**
  - `/portal` (`StudentPortalDashboard.tsx`)
  - `/my-schedule` (`MySchedule.tsx`)
  - `/my-grades` (`MyGrades.tsx`)
  - `/my-attendance` (`MyAttendance.tsx`)

---

## Success Criteria

- [x] `POST /students/:id/account` cấp tài khoản `student` hash bcrypt; `student` đăng nhập nhận `httpOnly` cookie và vào `/portal`.
- [x] `POST /classes/:id/students` chặn trùng lịch (`409`), chặn lớp đầy (`400`), chặn giáo viên không phụ trách lớp (`403`).
- [x] `POST /attendance/class/:classId` upsert đúng theo `(classId, date)`, chặn giáo viên không phụ trách (`403`), `GET /attendance/class/:classId/summary` & `GET /classes/:id/stats` tính đúng tỷ lệ chuyên cần và cờ `warning` khi vắng `>= 20%`.
- [x] `/student-portal/*` chỉ trả dữ liệu của chính `req.user.id`, trả `403` với `admin`/`teacher`, và `student` bị trả `403` trên mọi API quản trị.
- [x] Toàn bộ 21 test V1 + bộ test mới V2 pass 100%; `server` & `frontend` pass `npm run typecheck`; `frontend` pass `CI=true npm run build`; `npm run seed` nạp sạch cả tài khoản sinh viên mẫu & buổi điểm danh mẫu.

---

## Boundaries (Delta từ SPEC.md)

- **Always:** Mọi endpoint `/student-portal/*` phải lấy `studentId` từ DB thông qua `Student.findOne({ user: req.user.id })`, tuyệt đối không tin `req.params`/`req.query` để tra sinh viên khác.
- **Never:** Không cho phép `/auth/register` nhận `role: "student"` hay `"admin"`; không để `teacher` chỉnh sửa ghi danh/điểm danh của lớp thuộc giáo viên khác.
