import { Router } from "express";
import {
  forgotPassword,
  verifyResetToken,
  resetPassword,
} from "../controllers/password.controller";
import { validate } from "../middlewares/validate.middleware";
import {
  forgotPasswordSchema,
  resetPasswordSchema,
} from "../validators/auth.validator";

const router = Router();

router.post("/forgot", validate(forgotPasswordSchema), forgotPassword);
router.get("/verify/:token", verifyResetToken);
router.post("/reset", validate(resetPasswordSchema), resetPassword);

export default router;
