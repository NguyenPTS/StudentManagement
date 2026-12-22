import { Router } from "express";
import { authenticateJWT, authorizeRole } from "../middlewares/auth.middleware";
import { getDashboardOverview } from "../controllers/dashboard.controller";

const router = Router();

router.use(authenticateJWT, authorizeRole(["admin", "teacher"]));
router.get("/overview", getDashboardOverview);

export default router;
