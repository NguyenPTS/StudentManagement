# Implementation Plan: StudentManagement System Remediation (V1)

- **Source spec:** [SPEC.md](../SPEC.md)
- **Source intent:** [docs/intent/system-remediation.md](../docs/intent/system-remediation.md)
- **Task list target:** [tasks/todo.md](todo.md)

## Overview

Khôi phục, vá toàn bộ lỗ hổng bảo mật mức Critical/High, sửa các lỗi logic và đồng bộ hợp đồng API cho 7 module cốt lõi (`Auth`, `Users`, `Students`, `Classes`, `Teachers`, `Grades`, `Reset Password`), xóa triệt để dead code/dependency trùng lặp theo kỷ luật `ponytail`, bổ sung lớp hardening API (Zod, `helmet`, rate limiting, CORS chặt, pagination), bộ test nền chạy độc lập không cần MongoDB ngoài, và cập nhật tài liệu + ADRs.

## Dependency Graph

```text
Task 1 (Deps & scripts)
  └── Task 2 (Env + Core Middlewares: auth/error/logger)
        ├── Task 3 (Auth Cookie + Register fix + Profile API + app.ts/index.ts)
        │     └── Task 5 (FE AuthContext /auth/me + axios withCredentials + ProtectedRoute)
        │           └── Task 6 (FE Layout <Outlet /> + Sidebar phẳng + routes/index.tsx)
        └── Task 4 (Critical fixes: classes auth, teacher hash, strip student logs)
              │
              ▼ [Checkpoint P0]
        Task 7 (Bug fixes: class/grade/student/admin.seed)
        Task 8 (Bug fixes: teacher model/controller + grade/password routes)
              └── Task 9 (FE Services contract alignment)
                    └── Task 10 (FE Pages: TeacherList/Form, GradeManagement, ResetPassword, Profile)
                          ├── Task 11 (Backend dead code & dep cleanup)
                          └── Task 12 (Frontend dead code & dep cleanup)
                                │
                                ▼ [Checkpoint P1]
                          Task 13 (Security hardening: helmet, rate-limit, CORS, validate, pagination util)
                                └── Task 14 (Zod validators & route boundary validation)
                                      └── Task 15 (Pagination envelope + escapeRegex BE & FE sync)
                                            │
                                            ▼ [Checkpoint P2-Hardening]
                                      ├── Task 16 (Backend Jest + Supertest suite)
                                      ├── Task 17 (Frontend RTL smoke tests + npm audit triage)
                                      └── Task 18 (.env.example, README, Swagger, 3 ADRs)
                                            │
                                            ▼ [Checkpoint P2-Final]
```

## Architecture Decisions

1. **Tách `server/src/app.ts` (Express app thuần) khỏi `server/src/index.ts` (DB connect + `listen`)**: Cho phép Supertest test toàn bộ HTTP pipeline mà không cần mở port hay kết nối MongoDB thật.
2. **Dual-read JWT (`httpOnly` cookie ưu tiên + `Authorization: Bearer` fallback)**: Chống đánh cắp token qua XSS trên trình duyệt (`sameSite: "lax"`, `withCredentials: true`) nhưng vẫn cho phép dùng Swagger UI và automated API tests thuận tiện.
3. **1 cây route phẳng Frontend + 1 hệ UI (Ant Design + Tailwind)**: Cắt bỏ hoàn toàn tình trạng trùng lặp 3 thư mục trang (`admin/`, `teacher/`, `management/`), 4 Route Guard và 3 hệ UI.
4. **Pagination envelope chuẩn `{ data, pagination: { total, page, limit, pages } }`**: Thống nhất format danh sách cho toàn bộ list endpoints thay vì mỗi controller trả một kiểu khác nhau.

## Task List Index

### Phase 1 — P0: Nền tảng, Bảo mật Critical & Khôi phục Build
- [x] Task 1: Cài dependencies nền & bổ sung scripts `typecheck` / `test`
- [x] Task 2: Chuẩn hóa env fail-fast & bộ middleware lõi Backend
- [x] Task 3: Vá Auth Critical, chuyển phiên `httpOnly` Cookie & ghép `app.ts` / `index.ts`
- [x] Task 4: Vá Critical ở `classes`, `teachers` & xóa log nhạy cảm `students`
- [x] **Checkpoint P0-BE:** Backend pass `npm run typecheck`
- [x] Task 5: Chuyển Frontend Auth sang Cookie + `/auth/me` & thống nhất `ProtectedRoute`
- [x] Task 6: Khôi phục Layout `<Outlet />`, Sidebar phẳng & Router Frontend
- [x] **Checkpoint P0 (Full):** BE & FE pass `typecheck`; FE pass `npm run build`

### Phase 2 — P1: Sửa Bug Logic, Đồng bộ Contract & Dọn Dead Code (`ponytail`)
- [x] Task 7: Sửa bug logic Class, Grade, Student & Admin Seed
- [x] Task 8: Sửa bug logic Teacher & chuẩn hóa Grade / Password routes
- [x] Task 9: Đồng bộ Frontend Services & cắt hàm không có Backend
- [x] Task 10: Hoàn thiện UI cho Teacher, Grade, Reset Password & Profile
- [x] **Checkpoint P1-Contract:** 7 module khớp FE–BE, `typecheck` & `build` pass
- [x] Task 11: Xóa dead code & gỡ package thừa Backend
- [x] Task 12: Xóa dead code & gỡ package thừa Frontend
- [x] **Checkpoint P1 (Full):** Không còn dead code/import gãy, `typecheck` & `build` pass

### Phase 3 — P2: Hardening API, Kiểm thử Nền & Tài liệu
- [x] Task 13: Bật `helmet`, rate limiting, CORS chặt, `validate` middleware & `pagination` util
- [x] Task 14: Gắn Zod validation ở toàn bộ API route boundaries
- [x] Task 15: Chuẩn hóa Pagination envelope & `escapeRegex` trên BE–FE
- [x] **Checkpoint P2-Hardening:** BE & FE pass `typecheck` & `build`
- [x] Task 16: Viết bộ test nền Backend (Auth, RBAC, Validation, Domain Logic)
- [x] Task 17: Viết smoke test Frontend & rà soát `npm audit`
- [x] Task 18: Tạo `.env.example`, cập nhật `README.md`, Swagger & 3 ADRs
- [x] **Checkpoint P2 (Final):** Toàn bộ Success Criteria trong `SPEC.md` đạt xanh

## Parallelization Opportunities

- **Chạy tuần tự:** Task 1 → 2 → 3 → 5 → 6 (nền tảng Auth & Routing); Task 13 → 14 → 15 (Hardening + Pagination contract).
- **Có thể song song hóa sau khi xong điểm chốt trước đó:**
  - Task 3 & Task 4 (sau Task 2)
  - Task 7 & Task 8 (sau Checkpoint P0)
  - Task 11 & Task 12 (sau Checkpoint P1-Contract)
  - Task 16, Task 17 & Task 18 (sau Checkpoint P2-Hardening)

## Risks and Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| CRA (`react-scripts` 5) + TypeScript 4.9 kén phiên bản dependency hoặc có advisory ở transitive deps | Med | Không chạy `npm audit fix --force`; phân loại advisory theo reachability (build-time vs runtime) và ghi chú rõ |
| Express 5 (`^5.1.0`) xử lý `req.query` read-only khác Express 4 khi middleware ghi đè `req.query = parsed` | High | Trong `validate.middleware.ts`, chỉ gán đè `req.body` hoặc lưu `res.locals.validatedQuery` / kiểm chứng bằng `tsc` + Supertest ngay ở Task 13–16 |
| Xóa nhầm file đang được import ở Frontend khi dọn 3 thư mục `admin/`, `teacher/`, `management/` | Med | Grep toàn bộ import path trước khi xóa ở Task 12 và chạy `tsc --noEmit` + `npm run build` ngay sau đó |
| Chuyển đổi format list response sang `{ data, pagination }` làm vỡ component FE đang đọc mảng trực tiếp | High | Thực hiện đồng bộ BE + FE trong cùng Task 15 và verify bằng TypeScript + test |

## Open Questions

Không còn — toàn bộ câu hỏi đã được chốt trong [SPEC.md](../SPEC.md).
