import { Router } from "express";
import { createCheckIn, listCheckIns } from "../controllers/checkin.controller.js";
import { createHabit, deleteHabit, getHabit, listHabits, updateHabit } from "../controllers/habit.controller.js";
import { requireAuth } from "../middleware/auth.js";

export const habitRouter = Router();
habitRouter.use(requireAuth);

habitRouter.get("/", listHabits);
habitRouter.post("/", createHabit);
habitRouter.get("/:id", getHabit);
habitRouter.put("/:id", updateHabit);
habitRouter.delete("/:id", deleteHabit);

habitRouter.get("/:id/checkins", listCheckIns);
habitRouter.post("/:id/checkins", createCheckIn);
