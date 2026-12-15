import { z } from "zod";

export const ReasoningEffortSchema = z.enum(
  ["none", "low", "medium", "high", "xhigh", "max"],
  "reasoning effort must be one of: none, low, medium, high, xhigh, max",
);

export const AgentEnvSchema = z.object({
  OPENAI_API_KEY: z
    .string({ error: "OPENAI_API_KEY is required" })
    .trim()
    .min(1, "OPENAI_API_KEY must not be empty"),
  OPENAI_MODEL: z
    .string({ error: "OPENAI_MODEL is required" })
    .trim()
    .min(1, "OPENAI_MODEL must not be empty"),
  PLANNER_REASONING_EFFORT: ReasoningEffortSchema.default("low"),
  TECHNICAL_REASONING_EFFORT: ReasoningEffortSchema.default("low"),
  SECURITY_REASONING_EFFORT: ReasoningEffortSchema.default("low"),
  ADOPTION_REASONING_EFFORT: ReasoningEffortSchema.default("low"),
  SYNTHESIZER_REASONING_EFFORT: ReasoningEffortSchema.default("medium"),
});

export const PlannerOutputSchema = z.object({
  specialistATask: z.string(),
  specialistBTask: z.string(),
});

export const SpecialistOutputSchema = z.object({
  agentName: z.string(),
  output: z.string(),
});

export const SynthesizerOutputSchema = z.object({
  finalOutput: z.string(),
});

export type ReasoningEffort = z.infer<typeof ReasoningEffortSchema>;
export type AgentEnv = z.infer<typeof AgentEnvSchema>;
export type PlannerOutput = z.infer<typeof PlannerOutputSchema>;
export type SpecialistOutput = z.infer<typeof SpecialistOutputSchema>;
export type SynthesizerOutput = z.infer<typeof SynthesizerOutputSchema>;
