import { Router } from "express";
import {
  login,
  register,
  logout,
  getCurrentUser,
  updateCurrentUser,
  changePassword,
} from "../controllers/auth.controller";
import { authenticateJWT } from "../middlewares/auth.middleware";
import { validate } from "../middlewares/validate.middleware";
import {
  loginSchema,
  registerSchema,
  updateProfileSchema,
  changePasswordSchema,
} from "../validators/auth.validator";

const router = Router();

router.post("/login", validate(loginSchema), login);
router.post("/register", validate(registerSchema), register);
router.post("/logout", logout);

router.get("/me", authenticateJWT, getCurrentUser);
router.patch(
  "/me",
  authenticateJWT,
  validate(updateProfileSchema),
  updateCurrentUser
);
router.post(
  "/change-password",
  authenticateJWT,
  validate(changePasswordSchema),
  changePassword
);

export default router;
