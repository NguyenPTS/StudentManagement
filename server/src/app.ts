import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import swaggerUi from "swagger-ui-express";
import { env } from "./config/env";
import { swaggerSpec } from "./config/swagger";
import { requestLogger } from "./middlewares/logger.middleware";
import { errorHandler } from "./middlewares/error.middleware";
import authRoutes from "./routes/auth.routes";
import userRoutes from "./routes/user.routes";
import studentRoutes from "./routes/student.routes";
import classRoutes from "./routes/class.routes";
import teacherRoutes from "./routes/teacher.routes";
import gradeRoutes from "./routes/grade.routes";
import passwordRoutes from "./routes/password.routes";
import attendanceRoutes from "./routes/attendance.routes";
import studentPortalRoutes from "./routes/studentPortal.routes";
import dashboardRoutes from "./routes/dashboard.routes";

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: env.frontendUrl,
    credentials: true,
  })
);
app.use(cookieParser());
app.use(express.json({ limit: "1mb" }));
app.use(requestLogger);

const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () =>
    process.env.NODE_ENV === "test" &&
    process.env.ENABLE_RATE_LIMIT_IN_TEST !== "true",
  message: {
    message: "Quá nhiều yêu cầu xác thực, vui lòng thử lại sau 15 phút",
  },
});

app.use("/auth/login", authRateLimiter);
app.use("/auth/register", authRateLimiter);
app.use("/password/forgot", authRateLimiter);
app.use("/password/reset", authRateLimiter);

if (env.nodeEnv !== "test") {
  app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));
}

app.use("/auth", authRoutes);
app.use("/users", userRoutes);
app.use("/students", studentRoutes);
app.use("/classes", classRoutes);
app.use("/teachers", teacherRoutes);
app.use("/grades", gradeRoutes);
app.use("/password", passwordRoutes);
app.use("/attendance", attendanceRoutes);
app.use("/student-portal", studentPortalRoutes);
app.use("/dashboard", dashboardRoutes);

app.get("/", (_req, res) => {
  res.json({ status: "ok", message: "StudentManagement API is running" });
});

app.use(errorHandler);

export default app;
