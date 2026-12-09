import { Router, Request, Response, NextFunction } from "express";
import { z } from "zod";
import {
  buildIntegratedTripPlan,
  listAccessibleDestinations,
} from "./planner.service";

const router = Router();

const coordSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  label: z.string().trim().min(1).max(120).optional(),
});

const tripPlanSchema = z.object({
  origin: coordSchema,
  destination: coordSchema,
  tempat_id: z.string().trim().min(1).optional(),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD")
    .default(() => new Date().toISOString().slice(0, 10)),
  arrivalTime: z
    .string()
    .regex(/^\d{2}:\d{2}$/, "Format jam tiba harus HH:mm")
    .default("12:00"),
  mode: z.enum(["walk", "motorcycle", "car"]).default("walk"),
  radius: z.number().int().min(50).max(5000).default(500),
});

router.get("/destinations", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const accessibleOnly = req.query.accessibleOnly === "true";
    const perPage = req.query.perPage ? Number(req.query.perPage) : 20;
    const result = await listAccessibleDestinations({
      accessibleOnly,
      perPage: Number.isFinite(perPage) ? Math.min(Math.max(perPage, 1), 100) : 20,
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.post("/trip-plan", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = tripPlanSchema.parse(req.body);
    const result = await buildIntegratedTripPlan(body);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

export const plannerRouter = router;
