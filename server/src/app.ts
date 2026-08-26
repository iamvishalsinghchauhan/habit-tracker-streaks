import express from "express";
import cors from "cors";

import { env } from "./config/env.js";
import { authRouter } from "./routes/auth.routes.js";
import { habitRouter } from "./routes/habit.routes.js";
import { errorHandler, notFound } from "./middleware/error.js";

export const app = express();

app.use(
  cors({
    origin: ["http://localhost:5173", "http://127.0.0.1:5173"],
    credentials: true,
  })
);

app.use(express.json());

app.get("/health", (_req, res) => res.json({ ok: true }));

app.use("/api/auth", authRouter);
app.use("/api/habits", habitRouter);

app.use(notFound);
app.use(errorHandler);