import express, { type NextFunction, type Request, type Response } from "express";
import OpenAI from "openai";
import { HealthResponseSchema } from "../stages/01-express-skeleton/contract.ts";
import {
  AnalyzeRequestSchema,
  AnalyzeResponseSchema,
  ApiErrorResponseSchema,
} from "../stages/04-api-and-docs/contract.ts";
import { runRiskAnalysis } from "./agents/riskAnalysis.ts";
import type { AgentRunner } from "./agents/runAgent.ts";

export function createApp(runner?: AgentRunner) {
  const app = express();
  app.use(express.json({ limit: "100kb" }));

  app.get("/health", (_req, res) => {
    const body = HealthResponseSchema.parse({ status: "ok" });
    res.status(200).json(body);
  });

  app.post("/analyze", async (req, res) => {
    const parsed = AnalyzeRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      const errorBody = ApiErrorResponseSchema.parse({
        error: "Invalid request payload",
        details: parsed.error.issues.map((issue) => issue.message),
      });
      res.status(400).json(errorBody);
      return;
    }

    if (!runner) {
      const errorBody = ApiErrorResponseSchema.parse({
        error: "Agent runner is not configured",
      });
      res.status(503).json(errorBody);
      return;
    }

    const result = await runRiskAnalysis(parsed.data.question, runner);
    const body = AnalyzeResponseSchema.parse(result);
    res.status(200).json(body);
  });

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (
      err instanceof SyntaxError &&
      "status" in err &&
      (err as { status?: number }).status === 400
    ) {
      res
        .status(400)
        .json(ApiErrorResponseSchema.parse({ error: "Invalid JSON body" }));
      return;
    }

    if (err instanceof OpenAI.APIConnectionTimeoutError) {
      res.status(504).json(
        ApiErrorResponseSchema.parse({
          error: "Upstream LLM request timed out",
        }),
      );
      return;
    }

    if (
      err instanceof OpenAI.APIError ||
      err instanceof OpenAI.APIConnectionError
    ) {
      res.status(502).json(
        ApiErrorResponseSchema.parse({
          error: "Upstream LLM provider error",
        }),
      );
      return;
    }

    const message =
      err instanceof Error ? err.message : "Internal server error";
    res.status(500).json(ApiErrorResponseSchema.parse({ error: message }));
  });

  return app;
}
