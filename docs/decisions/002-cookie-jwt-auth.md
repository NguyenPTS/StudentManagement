# ADR-002: Xác thực bằng HttpOnly Cookie kết hợp Bearer Fallback

## Status
Accepted

## Date
2026-12-22

## Context
Phiên bản cũ lưu JWT trong `localStorage` và gửi qua `Authorization: Bearer`, dễ bị đánh cắp nếu xảy ra XSS. Đồng thời `AuthContext` không gọi `/auth/me` khi tải lại trang khiến phiên người dùng bị rơi ngay khi F5. Tuy nhiên, hệ thống vẫn cần hỗ trợ Swagger UI và các bài kiểm thử API tự động.

## Decision
- Backend cấp JWT trong cookie `access_token` với `httpOnly: true`, `sameSite: "lax"`, `secure: NODE_ENV === "production"`, `maxAge: 1h`, và cung cấp `POST /auth/logout` cùng `GET /auth/me`.
- Frontend bật `withCredentials: true` trên `axiosInstance`, không lưu JWT trong `localStorage`, và hydrate trạng thái đăng nhập từ `GET /auth/me`.
- `authenticateJWT` ưu tiên đọc cookie `access_token`, đồng thời giữ fallback đọc `Authorization: Bearer` cho Swagger và automated tests.

## Alternatives Considered
- **Giữ nguyên `localStorage` + Bearer:** Ít chỉnh sửa hơn nhưng giữ nguyên rủi ro đánh cắp token qua XSS.
- **Thuần Cookie không có Bearer fallback:** An toàn tương đương cho trình duyệt nhưng bất tiện hơn khi gọi thử API trên Swagger/CLI.

## Consequences
- Ngăn JavaScript trên trình duyệt đọc token phiên đăng nhập.
- CORS bắt buộc chỉ định rõ `FRONTEND_URL` kèm `credentials: true` (không được dùng wildcard `*`).
- Cần đồng bộ `cookie-parser` và tránh gọi redirect 401 vô hạn khi `GET /auth/me` trả về 401.
