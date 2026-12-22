# ADR-001: Chuẩn hóa MongoDB & Mongoose, gỡ bỏ Prisma thừa

## Status
Accepted

## Date
2026-12-22

## Context
Trong mã nguồn ban đầu tồn tại song song hai lớp dữ liệu: toàn bộ 5 model, controller và seed đang chạy trên MongoDB/Mongoose, trong khi vẫn còn `server/prisma/schema.prisma` (PostgreSQL), `server/src/seed.ts` và dependency `@prisma/client` không hề được sử dụng. Việc giữ cả hai gây nhầm lẫn về nguồn dữ liệu thật, tăng kích thước cài đặt và làm sai lệch tài liệu.

## Decision
Chuẩn hóa toàn bộ tầng lưu trữ của V1 trên **MongoDB + Mongoose** và xóa hoàn toàn `server/prisma/`, `server/src/seed.ts`, cùng dependency `@prisma/client`.

## Alternatives Considered
- **Chuyển toàn bộ sang PostgreSQL + Prisma:** Đòi hỏi viết lại toàn bộ 5 model, 7 controller và bộ seed, vượt quá phạm vi ổn định/bảo mật hệ thống V1.
- **Giữ song song cả hai:** Tạo nợ kỹ thuật và hiểu nhầm cho người bảo trì/AI agent.

## Consequences
- Một nguồn sự thật duy nhất cho schema dữ liệu tại `server/src/models/`.
- Giảm đáng kể dependency và tránh lỗi khi cài đặt/build không có Prisma generate step.
- Nếu cần chuyển sang RDBMS ở V2, sẽ tạo delta spec và migration riêng.
