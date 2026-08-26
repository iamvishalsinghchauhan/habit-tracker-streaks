import type { Request, Response } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { calculateStreaks, getTodayLocalDate } from "../utils/timezone.js";

const habitSchema = z.object({
  name: z.string().trim().min(1).max(100),
  description: z.string().trim().max(500).optional().nullable()
});

async function getOwnedHabit(habitId: string, userId: string) {
  const habit = await prisma.habit.findFirst({
    where: { id: habitId, userId },
    include: { checkIns: { orderBy: { localDate: "desc" } } }
  });
  return habit;
}

function serializeHabit(habit: NonNullable<Awaited<ReturnType<typeof getOwnedHabit>>>, timezone: string) {
  const localDates = habit.checkIns.map(c => c.localDate);
  const today = getTodayLocalDate(timezone);
  return {
    id: habit.id,
    name: habit.name,
    description: habit.description,
    createdAt: habit.createdAt,
    completedToday: localDates.includes(today),
    ...calculateStreaks(localDates, timezone)
  };
}

export async function listHabits(req: Request, res: Response) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: req.user!.userId } });
  const habits = await prisma.habit.findMany({
    where: { userId: user.id },
    include: { checkIns: { select: { localDate: true } } },
    orderBy: { createdAt: "desc" }
  });

  res.json(habits.map(habit => {
    const localDates = habit.checkIns.map(c => c.localDate);
    const today = getTodayLocalDate(user.timezone);
    return {
      id: habit.id,
      name: habit.name,
      description: habit.description,
      createdAt: habit.createdAt,
      completedToday: localDates.includes(today),
      ...calculateStreaks(localDates, user.timezone)
    };
  }));
}

export async function createHabit(req: Request, res: Response) {
  const data = habitSchema.parse(req.body);
  const habit = await prisma.habit.create({
    data: { ...data, userId: req.user!.userId }
  });
  res.status(201).json(habit);
}

export async function getHabit(req: Request, res: Response) {
  const habit = await getOwnedHabit(req.params.id, req.user!.userId);
  if (!habit) return res.status(404).json({ error: "Habit not found" });

  const user = await prisma.user.findUniqueOrThrow({ where: { id: req.user!.userId } });
  res.json({
    ...serializeHabit(habit, user.timezone),
    checkIns: habit.checkIns
  });
}

export async function updateHabit(req: Request, res: Response) {
  const data = habitSchema.partial().parse(req.body);
  const existing = await prisma.habit.findFirst({
    where: { id: req.params.id, userId: req.user!.userId }
  });
  if (!existing) return res.status(404).json({ error: "Habit not found" });

  const habit = await prisma.habit.update({ where: { id: existing.id }, data });
  res.json(habit);
}

export async function deleteHabit(req: Request, res: Response) {
  const existing = await prisma.habit.findFirst({
    where: { id: req.params.id, userId: req.user!.userId }
  });
  if (!existing) return res.status(404).json({ error: "Habit not found" });

  await prisma.habit.delete({ where: { id: existing.id } });
  res.status(204).send();
}
