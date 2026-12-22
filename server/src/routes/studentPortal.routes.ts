import { Router } from "express";
import { authenticateJWT, authorizeRole } from "../middlewares/auth.middleware";
import {
  getPortalSummary,
  getPortalSchedule,
  getPortalGrades,
  getPortalAttendance,
} from "../controllers/studentPortal.controller";

const router = Router();

router.use(authenticateJWT, authorizeRole(["student"]));

router.get("/summary", getPortalSummary);
router.get("/schedule", getPortalSchedule);
router.get("/grades", getPortalGrades);
router.get("/attendance", getPortalAttendance);

export default router;
