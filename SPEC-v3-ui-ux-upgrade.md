# Spec Delta: V3 — Modern UI/UX Overhaul, Analytics Dashboard & Utilities

Status: implemented

- **Base Specs:** [SPEC.md](SPEC.md), [SPEC-v2-attendance-portal.md](SPEC-v2-attendance-portal.md)
- **Source Intent:** [docs/intent/v3-ui-ux-upgrade.md](docs/intent/v3-ui-ux-upgrade.md)

---

## Objective

Nâng cấp giao diện từ khung Ant Design mặc định lên hệ thống thiết kế thống nhất **Academic Indigo + Slate**, bổ sung trực quan hóa dữ liệu thật (`@ant-design/charts`), lưới thời khóa biểu tuần, Side Drawer xem nhanh, Chuông cảnh báo, Export CSV và Server-side Pagination mà không thêm dependency nặng.

---

## New Behavior

### 1. Backend Endpoint Tổng hợp (`GET /dashboard/overview`)
- Quyền: `authenticateJWT` + `authorizeRole(["admin", "teacher"])` (`student` nhận `403`).
- Response:
  ```ts
  {
    kpis: {
      totalStudents: number;
      activeStudents: number;
      totalClasses: number;
      activeClasses: number;
      totalTeachers: number;
      overallAttendanceRate: number;
      averageGrade: number;
    },
    gradeDistribution: { label: string; count: number }[], // 5 mức: Xuất sắc, Giỏi, Khá, Trung bình, Yếu
    classAttendance: { classId: string; code: string; name: string; attendanceRate: number; totalSessions: number }[],
    alerts: {
      id: string;
      type: "absence_warning" | "class_capacity";
      severity: "error" | "warning";
      title: string;
      description: string;
      link: string;
    }[]
  }
  ```
- Quy tắc tạo `alerts`:
  - `absence_warning`: Mỗi lớp có ít nhất 1 sinh viên vắng không phép `>= 20%` (ghi rõ số lượng sinh viên cảnh báo, link `/classes/:id/attendance`).
  - `class_capacity`: Lớp `active` có `students.length / maxStudents >= 0.9` (link `/classes/:id/students`).

### 2. Design System & Typography
- Font **Be Vietnam Pro** nạp từ Google Fonts trong `frontend/public/index.html`, cấu hình `fontFamily` trong `ConfigProvider` (`Root.tsx`) và `index.css`.
- Bảng màu **Academic Indigo + Slate**:
  - Light: `--color-primary: #4F46E5`, `--bg-canvas: #F8FAFC`, `--bg-surface: #FFFFFF`, `--border-subtle: #E2E8F0`.
  - Dark: `--color-primary: #6366F1`, `--bg-canvas: #0F172A`, `--bg-surface: #1E293B`, `--border-subtle: #334155`.
- Component chung gọn nhẹ: `PageHeader.tsx`, `csv.ts` (`exportToCsv` với UTF-8 BOM `\uFEFF`, escape dấu ngoặc kép/phẩy/xuống dòng an toàn).

### 3. App Shell & Navigation
- **Header:** Tích hợp nút thu gọn Sidebar trên desktop & mở drawer trên mobile, **Breadcrumb** tự động theo `location.pathname`, **Notification Bell** (`Popover` + `Badge` count từ `/dashboard/overview` cho staff hoặc `/student-portal/summary` cho student), **Role Badge**, avatar chữ cái đầu, nút đổi Dark/Light.
- **Sidebar:** Thương hiệu `EduFlow / StudentMgmt` tinh gọn, bo góc item menu theo token mới, bỏ nút collapse trôi nổi rời rạc trên nội dung.

### 4. Dashboards, Weekly Timetable, Side Drawers & Auth Pages
- **Admin/Teacher Dashboard (`/dashboard`):** Banner chào + 4 KPI cards có icon nền màu + biểu đồ `@ant-design/charts` (`Pie` phân bố xếp loại điểm + `Column` tỷ lệ chuyên cần theo lớp) + khối Cảnh báo & lối tắt nhanh.
- **Student Portal (`/portal` & `/my-schedule`):** Banner sinh viên + `Progress type="dashboard"` cho GPA & Chuyên cần + **Lưới Thời khóa biểu tuần** (cột Thứ 2 → Chủ nhật, thẻ màu theo môn, tô sáng cột Hôm nay).
- **Side Drawers:** Click xem nhanh trên `StudentList` (hồ sơ + trạng thái tài khoản Portal + nút cấp tài khoản/sửa) và `ClassList` (thông tin lớp + lịch học + `getStatistics` điểm TB & chuyên cần + nút Ghi danh / Điểm danh).
- **Auth Pages (`/login`, `/register`):** Split-screen gradient Indigo/Slate hiện đại giới thiệu 3 vai trò, không hiển thị mật khẩu mẫu.

### 5. Export CSV & Server-side Pagination
- `exportToCsv(filename, columns, rows)` (UTF-8 BOM) gắn vào nút **Xuất CSV** trên `StudentList`, `GradeManagement` và `ClassAttendance`.
- Services (`studentService`, `classService`, `teacherService`, `userService`) bổ sung `getPaginated(params)` trả `{ data, pagination }`; nối `current`, `pageSize`, `total`, `onChange` trực tiếp vào `<Table>` của 4 trang list.

---

## Success Criteria

- [x] `GET /dashboard/overview` trả dữ liệu chuẩn cho `admin`/`teacher`, chặn `student` với `403`.
- [x] Giao diện đồng bộ Academic Indigo + Slate, font Be Vietnam Pro, Light/Dark Mode tương phản rõ, Header có Breadcrumb + Chuông cảnh báo + Role Badge.
- [x] Admin/Teacher Dashboard hiển thị biểu đồ `@ant-design/charts`; Student Portal `/my-schedule` hiển thị lưới lịch tuần tô sáng hôm nay.
- [x] Side Drawer hoạt động trên `StudentList` & `ClassList`; Export CSV hoạt động trên `StudentList`, `GradeManagement`, `ClassAttendance`; Server-side Pagination hoạt động trên 4 bảng quản lý.
- [x] `server` & `frontend` pass `npm run typecheck`, `npm test` (cũ + mới V3) và `frontend` pass `CI=true npm run build`.
