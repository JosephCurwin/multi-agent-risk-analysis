import {
  FinalRiskReportSchema,
  PlannerDecisionSchema,
  RiskAnalysisInputSchema,
  RiskAnalysisResultSchema,
  SpecialistOutputSchema,
  type FinalRiskReport,
  type RiskAnalysisResult,
} from "../../stages/03-risk-analysis/contract.ts";
import { PLANNER_INSTRUCTIONS } from "./prompts/planner.ts";
import { buildSpecialistInstructions } from "./prompts/specialists.ts";
import { SYNTHESIZER_INSTRUCTIONS } from "./prompts/synthesizer.ts";
import {
  createOpenAIClient,
  loadAgentEnv,
  runAgent,
  type AgentConfig,
  type AgentRunner,
} from "./runAgent.ts";

export const plannerRiskAgent: AgentConfig<typeof PlannerDecisionSchema> = {
  name: "planner_decision",
  instructions: PLANNER_INSTRUCTIONS,
  schema: PlannerDecisionSchema,
  reasoningEffort: "low",
};

export const technicalSpecialistAgent: AgentConfig<typeof SpecialistOutputSchema> = {
  name: "specialist_technical",
  instructions: buildSpecialistInstructions("technical"),
  schema: SpecialistOutputSchema,
  reasoningEffort: "low",
};

export const securitySpecialistAgent: AgentConfig<typeof SpecialistOutputSchema> = {
  name: "specialist_security_compliance",
  instructions: buildSpecialistInstructions("security_compliance"),
  schema: SpecialistOutputSchema,
  reasoningEffort: "low",
};

export const adoptionSpecialistAgent: AgentConfig<typeof SpecialistOutputSchema> = {
  name: "specialist_adoption_change",
  instructions: buildSpecialistInstructions("adoption_change"),
  schema: SpecialistOutputSchema,
  reasoningEffort: "low",
};

export const synthesizerRiskAgent: AgentConfig<typeof FinalRiskReportSchema> = {
  name: "final_risk_report",
  instructions: SYNTHESIZER_INSTRUCTIONS,
  schema: FinalRiskReportSchema,
  reasoningEffort: "medium",
};

export function validateClarificationResult(
  result: Extract<RiskAnalysisResult, { status: "needs_clarification" }>,
): void {
  if (result.reason.trim().length === 0) {
    throw new Error("Clarification result must include a non-empty reason");
  }
  const validQuestions = result.clarifyingQuestions.filter(
    (q) => q.trim().length > 0,
  );
  if (validQuestions.length < 1) {
    throw new Error(
      "Clarification result must include at least 1 clarifying question",
    );
  }
}

export function validateReportIntegrity(report: FinalRiskReport): void {
  const summaryLength = report.summary.trim().length;
  if (summaryLength < 40 || summaryLength > 1500) {
    throw new Error(
      `Summary must be between 40 and 1500 characters (got ${summaryLength})`,
    );
  }

  if (report.keyRisks.length < 3 || report.keyRisks.length > 12) {
    throw new Error(
      `Report must contain between 3 and 12 keyRisks (got ${report.keyRisks.length})`,
    );
  }

  if (report.recommendedMitigations.length < 1) {
    throw new Error("Report must contain at least 1 recommended mitigation");
  }

  if (report.openQuestions.length < 1) {
    throw new Error("Report must contain at least 1 open question");
  }

  const riskIds = new Set<string>();
  for (const risk of report.keyRisks) {
    if (!/^R\d+$/.test(risk.id)) {
      throw new Error(`Malformed risk ID "${risk.id}" (expected format R1..Rn)`);
    }
    if (riskIds.has(risk.id)) {
      throw new Error(`Duplicate risk ID "${risk.id}"`);
    }
    riskIds.add(risk.id);
  }

  const addressedIds = new Set<string>();
  for (const mitigation of report.recommendedMitigations) {
    if (mitigation.owner.trim().length === 0) {
      throw new Error("Every mitigation must specify a non-empty owner");
    }
    for (const refId of mitigation.addressesRiskIds) {
      if (!riskIds.has(refId)) {
        throw new Error(`Invalid risk reference "${refId}" in mitigation`);
      }
      addressedIds.add(refId);
    }
  }

  for (const risk of report.keyRisks) {
    if (risk.severity === "high" && !addressedIds.has(risk.id)) {
      throw new Error(
        `High-severity risk "${risk.id}" is not addressed by any mitigation`,
      );
    }
  }
}

export function createLiveRiskRunner(options?: {
  model?: string;
  env?: NodeJS.ProcessEnv;
}): AgentRunner {
  const rawEnv = options?.env ?? process.env;
  const env = loadAgentEnv({
    ...rawEnv,
    ...(options?.model ? { OPENAI_MODEL: options.model } : {}),
  });
  const client = createOpenAIClient(env);

  const effortByAgent: Record<string, typeof env.PLANNER_REASONING_EFFORT> = {
    [plannerRiskAgent.name]: env.PLANNER_REASONING_EFFORT,
    [technicalSpecialistAgent.name]: env.TECHNICAL_REASONING_EFFORT,
    [securitySpecialistAgent.name]: env.SECURITY_REASONING_EFFORT,
    [adoptionSpecialistAgent.name]: env.ADOPTION_REASONING_EFFORT,
    [synthesizerRiskAgent.name]: env.SYNTHESIZER_REASONING_EFFORT,
  };

  return (agent, input) => {
    const reasoningEffort = effortByAgent[agent.name] ?? agent.reasoningEffort;
    return runAgent(
      client,
      { ...agent, ...(reasoningEffort ? { reasoningEffort } : {}) },
      input,
      env.OPENAI_MODEL,
    );
  };
}

export async function runRiskAnalysis(
  question: string,
  runner: AgentRunner,
): Promise<RiskAnalysisResult> {
  const { question: cleanQuestion } = RiskAnalysisInputSchema.parse({ question });
  const wrappedQuestion = `<user_question>\n${cleanQuestion}\n</user_question>`;

  const decision = PlannerDecisionSchema.parse(
    await runner(plannerRiskAgent, wrappedQuestion),
  );

  if (decision.status === "needs_clarification" || decision.subtasks === null) {
    const clarification = RiskAnalysisResultSchema.parse({
      status: "needs_clarification",
      reason: decision.reason,
      contradictionsOrGaps: decision.contradictionsOrGaps.filter(
        (g) => g.trim().length > 0,
      ),
      clarifyingQuestions: decision.clarifyingQuestions.filter(
        (q) => q.trim().length > 0,
      ),
    });
    if (clarification.status === "needs_clarification") {
      validateClarificationResult(clarification);
    }
    return clarification;
  }

  const { technicalTask, securityComplianceTask, adoptionChangeTask } =
    decision.subtasks;

  const specialistOutputs = await Promise.all([
    runner(
      technicalSpecialistAgent,
      `${wrappedQuestion}\n\n<subtask>\n${technicalTask}\n</subtask>`,
    ).then((res) => SpecialistOutputSchema.parse(res)),
    runner(
      securitySpecialistAgent,
      `${wrappedQuestion}\n\n<subtask>\n${securityComplianceTask}\n</subtask>`,
    ).then((res) => SpecialistOutputSchema.parse(res)),
    runner(
      adoptionSpecialistAgent,
      `${wrappedQuestion}\n\n<subtask>\n${adoptionChangeTask}\n</subtask>`,
    ).then((res) => SpecialistOutputSchema.parse(res)),
  ]);

  const synthesisInput = `${wrappedQuestion}\n\n<specialist_reports>\n${JSON.stringify(specialistOutputs, null, 2)}\n</specialist_reports>`;

  const report = FinalRiskReportSchema.parse(
    await runner(synthesizerRiskAgent, synthesisInput),
  );

  validateReportIntegrity(report);

  return RiskAnalysisResultSchema.parse({
    status: "completed",
    report,
    specialistOutputs,
  });
}
