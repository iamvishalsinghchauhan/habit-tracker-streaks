import type { Request, Response } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";

import { prisma } from "../lib/prisma.js";
import { signToken } from "../utils/auth.js";
import { assertValidTimezone } from "../utils/timezone.js";

const registerSchema = z.object({
  email: z
    .string()
    .email("Please enter a valid email")
    .transform((v) => v.toLowerCase().trim()),

  password: z
    .string()
    .min(8, "Password must contain at least 8 characters"),

  timezone: z.string().min(1, "Timezone is required"),
});

const loginSchema = z.object({
  email: z
    .string()
    .email("Please enter a valid email")
    .transform((v) => v.toLowerCase().trim()),

  password: z.string().min(1, "Password is required"),
});

export async function register(req: Request, res: Response) {
  try {
    const data = registerSchema.parse(req.body);

    assertValidTimezone(data.timezone);

    const existing = await prisma.user.findUnique({
      where: {
        email: data.email,
      },
    });

    if (existing) {
      return res.status(409).json({
        error: "Email is already registered",
      });
    }

    const passwordHash = await bcrypt.hash(data.password, 12);

    const user = await prisma.user.create({
      data: {
        email: data.email,
        passwordHash,
        timezone: data.timezone,
      },
    });

    const token = signToken({
      userId: user.id,
      email: user.email,
    });

    return res.status(201).json({
      token,
      user: {
        id: user.id,
        email: user.email,
        timezone: user.timezone,
      },
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        error: error.issues[0]?.message || "Invalid input",
      });
    }

    if (error instanceof Error) {
      return res.status(400).json({
        error: error.message,
      });
    }

    return res.status(500).json({
      error: "Failed to register user",
    });
  }
}

export async function login(req: Request, res: Response) {
  try {
    const data = loginSchema.parse(req.body);

    const user = await prisma.user.findUnique({
      where: {
        email: data.email,
      },
    });

    if (
      !user ||
      !(await bcrypt.compare(data.password, user.passwordHash))
    ) {
      return res.status(401).json({
        error: "Invalid email or password",
      });
    }

    const token = signToken({
      userId: user.id,
      email: user.email,
    });

    return res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        timezone: user.timezone,
      },
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        error: error.issues[0]?.message || "Invalid input",
      });
    }

    return res.status(500).json({
      error: "Failed to log in",
    });
  }
}

export async function me(req: Request, res: Response) {
  try {
    const user = await prisma.user.findUnique({
      where: {
        id: req.user!.userId,
      },
      select: {
        id: true,
        email: true,
        timezone: true,
        createdAt: true,
      },
    });

    if (!user) {
      return res.status(404).json({
        error: "User not found",
      });
    }

    return res.json(user);
  } catch {
    return res.status(500).json({
      error: "Failed to fetch user",
    });
  }
}