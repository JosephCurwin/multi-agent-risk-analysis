import express from "express";
import { HealthResponseSchema } from "../stages/01-express-skeleton/contract.ts";

export function createApp() {
  const app = express();
  app.use(express.json());

  app.get("/health", (_req, res) => {
    const body = HealthResponseSchema.parse({ status: "ok" });
    res.status(200).json(body);
  });

  return app;
}
