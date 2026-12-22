import express from "express";
import classController from "../controllers/class.controller";
import { authenticateJWT, authorizeRole } from "../middlewares/auth.middleware";
import { validate } from "../middlewares/validate.middleware";
import {
  createClassSchema,
  updateClassSchema,
  idParamSchema,
  classStudentBodySchema,
  classStudentParamsSchema,
} from "../validators/management.validator";

const router = express.Router();

router.use(authenticateJWT, authorizeRole(["admin", "teacher"]));

router.get("/", classController.getAll);
router.get("/:id", validate(idParamSchema, "params"), classController.getById);
router.get(
  "/:id/students",
  validate(idParamSchema, "params"),
  classController.getStudents
);
router.get(
  "/:id/stats",
  validate(idParamSchema, "params"),
  classController.getStats
);

router.post(
  "/",
  authorizeRole(["admin", "teacher"]),
  validate(createClassSchema),
  classController.create
);

router.put(
  "/:id",
  authorizeRole(["admin", "teacher"]),
  validate(idParamSchema, "params"),
  validate(updateClassSchema),
  classController.update
);

router.delete(
  "/:id",
  authorizeRole(["admin"]),
  validate(idParamSchema, "params"),
  classController.remove
);

router.post(
  "/:id/students",
  authorizeRole(["admin", "teacher"]),
  validate(idParamSchema, "params"),
  validate(classStudentBodySchema),
  classController.addStudent
);

router.delete(
  "/:id/students/:studentId",
  authorizeRole(["admin", "teacher"]),
  validate(classStudentParamsSchema, "params"),
  classController.removeStudent
);

export default router;
