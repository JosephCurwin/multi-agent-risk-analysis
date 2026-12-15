import { z } from "zod";

export const RiskAnalysisInputSchema = z.object({
  question: z
    .string({ error: "question is required" })
    .trim()
    .min(1, "question must not be empty"),
});

export const RiskDomainSchema = z.enum([
  "technical",
  "security_compliance",
  "adoption_change",
]);

export const RiskSeveritySchema = z.enum(["high", "medium", "low"]);

export const MitigationTimingSchema = z.enum([
  "pre_pilot",
  "during_pilot",
  "ongoing",
]);

export const OpenQuestionSchema = z.object({
  question: z.string(),
  targetStakeholder: z.string(),
});

export const PlannerDecisionSchema = z.object({
  status: z.enum(["ready", "needs_clarification"]),
  reason: z.string(),
  contradictionsOrGaps: z.array(z.string()),
  clarifyingQuestions: z.array(z.string()),
  subtasks: z
    .object({
      technicalTask: z.string(),
      securityComplianceTask: z.string(),
      adoptionChangeTask: z.string(),
    })
    .nullable(),
});

export const SpecialistRiskItemSchema = z.object({
  title: z.string(),
  description: z.string(),
  severity: RiskSeveritySchema,
  mitigation: z.string(),
});

export const SpecialistOutputSchema = z.object({
  domain: RiskDomainSchema,
  risks: z.array(SpecialistRiskItemSchema),
  openQuestions: z.array(OpenQuestionSchema),
});

export const FinalRiskItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  domain: z.enum([
    "technical",
    "security_compliance",
    "adoption_change",
    "cross_cutting",
  ]),
  severity: RiskSeveritySchema,
  description: z.string(),
});

export const RecommendedMitigationSchema = z.object({
  action: z.string(),
  addressesRiskIds: z.array(z.string()),
  owner: z.string(),
  timing: MitigationTimingSchema,
});

export const FinalRiskReportSchema = z.object({
  summary: z.string(),
  keyRisks: z.array(FinalRiskItemSchema),
  recommendedMitigations: z.array(RecommendedMitigationSchema),
  openQuestions: z.array(OpenQuestionSchema),
  resolvedOverlapsOrContradictions: z.array(z.string()),
});

export const RiskAnalysisResultSchema = z.discriminatedUnion("status", [
  z.object({
    status: z.literal("needs_clarification"),
    reason: z.string(),
    contradictionsOrGaps: z.array(z.string()),
    clarifyingQuestions: z.array(z.string()),
  }),
  z.object({
    status: z.literal("completed"),
    report: FinalRiskReportSchema,
    specialistOutputs: z.array(SpecialistOutputSchema),
  }),
]);

export type RiskAnalysisInput = z.infer<typeof RiskAnalysisInputSchema>;
export type RiskDomain = z.infer<typeof RiskDomainSchema>;
export type PlannerDecision = z.infer<typeof PlannerDecisionSchema>;
export type SpecialistOutput = z.infer<typeof SpecialistOutputSchema>;
export type FinalRiskReport = z.infer<typeof FinalRiskReportSchema>;
export type RiskAnalysisResult = z.infer<typeof RiskAnalysisResultSchema>;
