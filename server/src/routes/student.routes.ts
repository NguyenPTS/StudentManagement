import { Router } from "express";
import { authenticateJWT, authorizeRole } from "../middlewares/auth.middleware";
import { validate } from "../middlewares/validate.middleware";
import {
  createStudentSchema,
  updateStudentSchema,
  provisionStudentAccountSchema,
  idParamSchema,
} from "../validators/management.validator";
import {
  getStudents,
  getStudentById,
  createStudent,
  provisionStudentAccount,
  updateStudent,
  deleteStudent,
} from "../controllers/student.controller";

const router = Router();

router.use(authenticateJWT, authorizeRole(["admin", "teacher"]));

router.get("/", getStudents);
router.get("/:id", validate(idParamSchema, "params"), getStudentById);
router.post("/", validate(createStudentSchema), createStudent);
router.post(
  "/:id/account",
  validate(idParamSchema, "params"),
  validate(provisionStudentAccountSchema),
  provisionStudentAccount
);
router.put(
  "/:id",
  validate(idParamSchema, "params"),
  validate(updateStudentSchema),
  updateStudent
);
router.delete("/:id", validate(idParamSchema, "params"), deleteStudent);

export default router;
