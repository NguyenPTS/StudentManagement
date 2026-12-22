# Statement of Intent — StudentManagement V3 (UI/UX Upgrade & Smart Utilities)

- **Ngày chốt:** 2026-12-22
- **Trạng thái:** Confirmed

## Tổng quan

- **Outcome:** Nâng cấp toàn diện giao diện và trải nghiệm người dùng của **StudentManagement** lên chuẩn SaaS EdTech hiện đại (Design System Academic Indigo + Slate, Dashboard biểu đồ thật bằng `@ant-design/charts`, Lưới thời khóa biểu tuần, Side Drawer xem nhanh, Chuông thông báo cảnh báo, Export CSV tiếng Việt và phân trang thật từ server).
- **User:** `admin`, `teacher`, `student` (desktop & mobile, Light Mode mặc định + Dark Mode chuẩn tương phản).
- **Constraint:** Tuân thủ tối giản `ponytail` (không cài thêm thư viện UI/CSV mới), giữ toàn bộ 23 test BE + 4 test FE V1/V2 pass.

## Phạm vi

1. **Design System & Typography:** Font **Be Vietnam Pro**, bảng màu **Academic Indigo + Slate** (`#4F46E5`, nền `#F8FAFC`, Dark `#0F172A`/`#1E293B`, card bo góc 12px) đồng bộ vào `ConfigProvider` và CSS variables; thành phần `PageHeader`, `EmptyState`, Skeleton chuẩn.
2. **App Shell:** Sidebar gọn tích hợp nút thu gọn; Header có **Breadcrumb** động, **Chuông cảnh báo (Notification Center)**, **Role Badge**, avatar chữ cái đầu, nút chuyển Dark/Light mượt.
3. **Backend Tổng hợp (`GET /dashboard/overview`) & Dashboard Biểu đồ:**
   - Thêm `GET /dashboard/overview` (`admin`/`teacher`, chặn `student` 403) trả KPI thật, phân bố điểm 5 mức, tỷ lệ chuyên cần theo lớp và danh sách cảnh báo (`vắng >= 20%`, `lớp đầy >= 90%`).
   - Admin/Teacher Dashboard có banner + 4 KPI cards + biểu đồ phân bố điểm & tỷ lệ chuyên cần (`@ant-design/charts`) + khối Cảnh báo & lối tắt nhanh.
   - Student Portal (`/portal` & `/my-schedule`) có banner + vòng tròn tiến độ GPA/Chuyên cần + **Lưới Thời khóa biểu tuần trực quan** (tô sáng Hôm nay).
4. **Tương tác & Tiện ích:**
   - **Side Drawer xem nhanh** cho Sinh viên (`StudentList`) và Lớp học (`ClassList`).
   - Trang **Đăng nhập (`/login`)** & **Đăng ký (`/register`)** split-screen gradient hiện đại, thuần sạch chuẩn production (không hiển thị mật khẩu mẫu).
   - **Export CSV (UTF-8 BOM)** trên `StudentList`, `GradeManagement`, `ClassAttendance`.
   - **Server-side Pagination & Search** cho `StudentList`, `ClassList`, `TeacherList`, `UserManagement`.

## Ngoài phạm vi (Out of Scope)

- Chưa làm Import CSV hàng loạt, Push/Email notification tự động, Realtime WebSocket, hay chuyển CRA → Vite.
