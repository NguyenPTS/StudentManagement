import { Router } from "express";
import { authenticateJWT, authorizeRole } from "../middlewares/auth.middleware";
import { validate } from "../middlewares/validate.middleware";
import {
  classIdParamSchema,
  upsertAttendanceSchema,
} from "../validators/management.validator";
import {
  getClassAttendance,
  upsertClassAttendance,
  getClassAttendanceSummary,
} from "../controllers/attendance.controller";

const router = Router();

router.use(authenticateJWT, authorizeRole(["admin", "teacher"]));

router.get(
  "/class/:classId",
  validate(classIdParamSchema, "params"),
  getClassAttendance
);

router.post(
  "/class/:classId",
  validate(classIdParamSchema, "params"),
  validate(upsertAttendanceSchema),
  upsertClassAttendance
);

router.get(
  "/class/:classId/summary",
  validate(classIdParamSchema, "params"),
  getClassAttendanceSummary
);

export default router;
