import { Router } from "express";
import { authMiddleware } from "../middleware/auth";
import { register, login, getProfile } from "../controllers/auth.controller";

const router = Router();

router.post("/register", register);

router.post("/login", login);

router.get("/me", authMiddleware, getProfile);

export default router;
