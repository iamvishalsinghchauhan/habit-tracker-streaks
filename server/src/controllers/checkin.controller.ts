import type { Request, Response } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import {
  getHabitCreationLocalDate,
  getTodayLocalDate,
  isBeforeLocalDate,
  isFutureLocalDate,
  localDateToCompletedAt,
  parseLocalDate
} from "../utils/timezone.js";

const checkInSchema = z.object({
  localDate: z.string().optional()
});

export async function createCheckIn(req: Request, res: Response) {
  const data = checkInSchema.parse(req.body);
  const user = await prisma.user.findUniqueOrThrow({ where: { id: req.user!.userId } });

  const habit = await prisma.habit.findFirst({
    where: { id: req.params.id, userId: user.id }
  });
  if (!habit) return res.status(404).json({ error: "Habit not found" });

  const localDate = data.localDate ?? getTodayLocalDate(user.timezone);
  parseLocalDate(localDate, user.timezone);

  if (isFutureLocalDate(localDate, user.timezone)) {
    return res.status(400).json({ error: "Cannot check in for a future local date" });
  }

  const habitCreationDate = getHabitCreationLocalDate(habit.createdAt, user.timezone);
  if (isBeforeLocalDate(localDate, habitCreationDate, user.timezone)) {
    return res.status(400).json({
      error: `Cannot check in before the habit was created (${habitCreationDate})`
    });
  }

  const existing = await prisma.checkIn.findUnique({
    where: { habitId_localDate: { habitId: habit.id, localDate } }
  });
  if (existing) {
    return res.status(409).json({ error: "A check-in already exists for this local day" });
  }

  const checkIn = await prisma.checkIn.create({
    data: {
      habitId: habit.id,
      localDate,
      completedAt: localDateToCompletedAt(localDate, user.timezone)
    }
  });

  res.status(201).json(checkIn);
}

export async function listCheckIns(req: Request, res: Response) {
  const habit = await prisma.habit.findFirst({
    where: { id: req.params.id, userId: req.user!.userId }
  });
  if (!habit) return res.status(404).json({ error: "Habit not found" });

  const checkIns = await prisma.checkIn.findMany({
    where: { habitId: habit.id },
    orderBy: { localDate: "desc" }
  });
  res.json(checkIns);
}
