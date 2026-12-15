import { z } from "zod";
import {
  RiskAnalysisInputSchema,
  RiskAnalysisResultSchema,
} from "../03-risk-analysis/contract.ts";

export const AnalyzeRequestSchema = RiskAnalysisInputSchema;
export const AnalyzeResponseSchema = RiskAnalysisResultSchema;

export const ApiErrorResponseSchema = z.object({
  error: z.string().min(1, "error message must not be empty"),
  details: z.array(z.string()).optional(),
});

export type AnalyzeRequest = z.infer<typeof AnalyzeRequestSchema>;
export type AnalyzeResponse = z.infer<typeof AnalyzeResponseSchema>;
export type ApiErrorResponse = z.infer<typeof ApiErrorResponseSchema>;
