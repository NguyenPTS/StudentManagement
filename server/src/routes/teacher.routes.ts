import express, { Router } from "express";
import { authenticateJWT, authorizeRole } from "../middlewares/auth.middleware";
import { validate } from "../middlewares/validate.middleware";
import {
  createTeacherSchema,
  updateTeacherSchema,
  teacherStatusSchema,
  teacherRatingSchema,
  teacherClassBodySchema,
  idParamSchema,
} from "../validators/management.validator";
import teacherController from "../controllers/teacher.controller";

const router: Router = express.Router();

router.use(authenticateJWT, authorizeRole(["admin", "teacher"]));

router.get("/", teacherController.getAllTeachers);
router.get("/:id", validate(idParamSchema, "params"), teacherController.getTeacherById);
router.get(
  "/:id/classes",
  validate(idParamSchema, "params"),
  teacherController.getTeacherClasses
);
router.get(
  "/:id/stats",
  validate(idParamSchema, "params"),
  teacherController.getTeacherStats
);
router.post(
  "/:id/rating",
  validate(idParamSchema, "params"),
  validate(teacherRatingSchema),
  teacherController.addTeacherRating
);

router.post(
  "/",
  authorizeRole(["admin"]),
  validate(createTeacherSchema),
  teacherController.createTeacher
);
router.put(
  "/:id",
  authorizeRole(["admin"]),
  validate(idParamSchema, "params"),
  validate(updateTeacherSchema),
  teacherController.updateTeacher
);
router.delete(
  "/:id",
  authorizeRole(["admin"]),
  validate(idParamSchema, "params"),
  teacherController.deleteTeacher
);
router.put(
  "/:id/status",
  authorizeRole(["admin"]),
  validate(idParamSchema, "params"),
  validate(teacherStatusSchema),
  teacherController.updateTeacherStatus
);
router.post(
  "/:id/classes",
  authorizeRole(["admin"]),
  validate(idParamSchema, "params"),
  validate(teacherClassBodySchema),
  teacherController.addTeacherClass
);
router.delete(
  "/:id/classes/:classId",
  authorizeRole(["admin"]),
  teacherController.removeTeacherClass
);

export default router;
