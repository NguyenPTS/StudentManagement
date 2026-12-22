import { Router } from "express";
import { authenticateJWT, authorizeRole } from "../middlewares/auth.middleware";
import { validate } from "../middlewares/validate.middleware";
import {
  createUserSchema,
  updateUserSchema,
  idParamSchema,
} from "../validators/management.validator";
import {
  getUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
} from "../controllers/user.controller";

const router = Router();

router.use(authenticateJWT, authorizeRole(["admin"]));

router.get("/", getUsers);
router.get("/:id", validate(idParamSchema, "params"), getUserById);
router.post("/", validate(createUserSchema), createUser);
router.put(
  "/:id",
  validate(idParamSchema, "params"),
  validate(updateUserSchema),
  updateUser
);
router.delete("/:id", validate(idParamSchema, "params"), deleteUser);

export default router;
