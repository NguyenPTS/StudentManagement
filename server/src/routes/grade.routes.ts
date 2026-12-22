import { Router } from "express";
import {
  createOrUpdateGrade,
  getStudentGrade,
  getClassGrades,
  getClassStatistics,
  deleteGrade,
} from "../controllers/grade.controller";
import { authenticateJWT, authorizeRole } from "../middlewares/auth.middleware";
import { validate } from "../middlewares/validate.middleware";
import { saveGradeSchema } from "../validators/management.validator";

const router = Router();

router.use(authenticateJWT);

router.get(
  "/class/:classId/statistics",
  authorizeRole(["teacher", "admin"]),
  getClassStatistics
);

router.get(
  "/class/:classId",
  authorizeRole(["teacher", "admin"]),
  getClassGrades
);

router.get(
  "/student/:studentId/class/:classId",
  authorizeRole(["teacher", "admin"]),
  getStudentGrade
);

router.post(
  "/",
  authorizeRole(["teacher", "admin"]),
  validate(saveGradeSchema),
  createOrUpdateGrade
);

router.delete(
  "/student/:studentId/class/:classId",
  authorizeRole(["teacher", "admin"]),
  deleteGrade
);

export default router;
