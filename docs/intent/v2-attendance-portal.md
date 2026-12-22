# Statement of Intent — StudentManagement V2 (Ghi danh UI, Điểm danh & Student Portal)

- **Ngày chốt:** 2026-12-22
- **Trạng thái:** Confirmed

## Tổng quan

- **Outcome:** Mở rộng **StudentManagement** với 3 năng lực liên kết chặt: **Ghi danh sinh viên vào lớp có kiểm tra trùng lịch**, **Điểm danh theo buổi học kèm cảnh báo chuyên cần**, và **Student Portal** cho vai trò `student` tự xem lịch học, bảng điểm và chuyên cần cá nhân.
- **User:** `admin` (toàn quyền mọi lớp), `teacher` (ghi danh & điểm danh lớp mình phụ trách), `student` (chỉ đọc dữ liệu học tập của chính mình + tự đổi mật khẩu).
- **Constraint:** Tuân thủ tối giản `ponytail`, giữ nguyên stack V1 (Express 5, Mongoose, Zod, `httpOnly` cookie, React 18, Ant Design 5 + Tailwind), không phá vỡ 21 test V1 đang pass.

## Phạm vi

1. **Liên kết `User` ↔ `Student` & Cấp tài khoản:** Mở rộng `User.role` thêm `"student"`; thêm `Student.user` (`ref: "User"`, `unique`, `sparse`); Admin/Teacher cấp tài khoản `student` (hash bcrypt) khi tạo hoặc cho sinh viên đã tồn tại; giữ `/auth/register` chỉ cho `teacher`; `seed` tạo sẵn tài khoản sinh viên mẫu.
2. **Ghi danh (`ClassStudents` UI + BE):** Kiểm tra sinh viên tồn tại, sĩ số `maxStudents`, chặn trùng lịch học (`academicYear` + `semester` + `dayOfWeek` + khung giờ chồng lấn với lớp `active` khác); quyền Admin mọi lớp / Teacher chỉ lớp phụ trách; UI `/classes/:id/students` thêm/gỡ sinh viên & xem sĩ số.
3. **Điểm danh (`Attendance`):** Model buổi học `(classId, date: YYYY-MM-DD)` unique, `markedBy`, `records: [{ studentId, status: present|late|absent|excused, note? }]`; API `/attendance/*` kèm thống kê & cảnh báo vắng `>= 20%`; đồng bộ tỷ lệ chuyên cần thật vào `GET /classes/:id/stats`; quyền Admin mọi lớp / Teacher chỉ lớp phụ trách; UI `/classes/:id/attendance`.
4. **Student Portal:** Nhóm API `/student-portal/*` (`summary`, `schedule`, `grades`, `attendance`) luôn suy ra sinh viên từ `req.user.id` → `Student.user` (chặn tuyệt đối IDOR); chặn `student` khỏi mọi API/route quản trị; Sidebar riêng với 4 màn hình (`/portal`, `/my-schedule`, `/my-grades`, `/my-attendance`) + `/profile`; `Login` điều hướng `student` → `/portal`.

## Ngoài phạm vi (Out of Scope)

- Sinh viên không tự đăng ký tài khoản hoặc tự đăng ký/rút lớp.
- Chưa làm QR điểm danh, thông báo email/push tự động, import/export Excel/CSV, hay chuyển CRA → Vite.
