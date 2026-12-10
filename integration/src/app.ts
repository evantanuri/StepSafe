import fs from "fs";
import path from "path";
import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import helmet from "helmet";
import swaggerUi from "swagger-ui-express";
import YAML from "yaml";
import { ZodError } from "zod";
import { env } from "./config/env";
import { plannerRouter } from "./modules/planner/planner.routes";

async function pingUpstream(url: string): Promise<"online" | "offline"> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
    return res.ok ? "online" : "offline";
  } catch {
    return "offline";
  }
}

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(cors());
  app.use(express.json());

  const openApiPath = path.resolve(__dirname, "../openapi.yaml");
  const openApiDocument = YAML.parse(fs.readFileSync(openApiPath, "utf8"));
  app.use(["/docs", "/api/docs"], swaggerUi.serve, swaggerUi.setup(openApiDocument));

  app.get("/api/health", async (_req: Request, res: Response) => {
    const [stepsafe, berangkatpas, culinear] = await Promise.all([
      pingUpstream(`${env.STEPSAFE_API_URL.replace(/\/+$/, "")}/health`),
      pingUpstream(`${env.BERANGKATPAS_API_URL.replace(/\/+$/, "")}/api/health`),
      pingUpstream(`${env.CULINEAR_API_URL.replace(/\/+$/, "")}/health`),
    ]);

    res.json({
      status: "ok",
      service: "stepsafe-integration",
      upstreams: { stepsafe, berangkatpas, culinear },
      timestamp: new Date().toISOString(),
    });
  });

  app.use("/api", plannerRouter);

  app.use((_req: Request, res: Response) => {
    res.status(404).json({
      error: "NOT_FOUND",
      message: "Endpoint layanan integrasi tidak ditemukan.",
    });
  });

  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof ZodError) {
      const details = err.issues
        .map((issue) => `${issue.path.join(".") || "input"}: ${issue.message}`)
        .join("; ");
      res.status(400).json({ error: "VALIDATION_ERROR", message: details });
      return;
    }

    console.error(err);
    res.status(500).json({
      error: "INTERNAL_SERVER_ERROR",
      message: "Terjadi kesalahan pada layanan integrasi.",
    });
  });

  return app;
}
