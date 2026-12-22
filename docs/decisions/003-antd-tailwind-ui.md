# ADR-003: Thống nhất giao diện với Ant Design 5 & Tailwind CSS

## Status
Accepted

## Date
2026-12-22

## Context
Frontend ban đầu cài đồng thời Ant Design 5, Radix UI Themes/Primitives và các component shadcn-style trong `components/ui/`, cùng 3 nhánh thư mục trang trùng lặp (`pages/admin/`, `pages/teacher/`, `pages/management/`). Thống kê mã nguồn cho thấy Ant Design được dùng ở 42 file trong khi `@radix-ui` chỉ nằm trong 5 wrapper hầu như không dùng.

## Decision
Thống nhất sử dụng **Ant Design 5** cho hệ thống component (Form, Table, Modal, Menu, Tabs) kết hợp **Tailwind CSS** cho bố cục tiện ích, và gom toàn bộ màn hình nghiệp vụ vào **1 cây route phẳng** dưới `pages/management/` + `pages/dashboard/` + `pages/profile/`. Gỡ bỏ toàn bộ `@radix-ui/*`, `components/ui/*`, `@craco/craco` và các thư mục trang/guard/layout trùng lặp.

## Alternatives Considered
- **Viết lại toàn bộ bằng Tailwind + Radix/shadcn:** Chi phí viết lại gần 40 màn hình quá lớn và nằm ngoài phạm vi V1.
- **Giữ nguyên cả hai thư viện UI:** Tăng bundle size, gây không nhất quán giao diện và khó bảo trì.

## Consequences
- Cắt giảm hơn 10 dependency thừa ở `frontend/package.json` và hàng chục file trùng lặp.
- Một `ProtectedRoute`, một `Layout` (dùng `<Outlet />`), một `Sidebar` duy nhất cho cả `admin` và `teacher`.
- Việc chuyển sang Vite (thay Create React App) được tách rõ sang V2 backlog.
