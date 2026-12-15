import {
  PlannerOutputSchema,
  SpecialistOutputSchema,
  SynthesizerOutputSchema,
  type SynthesizerOutput,
} from "../../stages/02-agent-skeleton/contract.ts";
import type { AgentConfig, AgentRunner } from "./runAgent.ts";

export const plannerAgent: AgentConfig<typeof PlannerOutputSchema> = {
  name: "planner",
  instructions: "Placeholder planner agent.",
  schema: PlannerOutputSchema,
};

export const specialistAAgent: AgentConfig<typeof SpecialistOutputSchema> = {
  name: "specialist_a",
  instructions: "Placeholder specialist A agent.",
  schema: SpecialistOutputSchema,
};

export const specialistBAgent: AgentConfig<typeof SpecialistOutputSchema> = {
  name: "specialist_b",
  instructions: "Placeholder specialist B agent.",
  schema: SpecialistOutputSchema,
};

export const synthesizerAgent: AgentConfig<typeof SynthesizerOutputSchema> = {
  name: "synthesizer",
  instructions: "Placeholder synthesizer agent.",
  schema: SynthesizerOutputSchema,
};

export async function runOrchestration(
  input: string,
  runner: AgentRunner,
): Promise<SynthesizerOutput> {
  const plan = PlannerOutputSchema.parse(await runner(plannerAgent, input));

  const [specialistA, specialistB] = await Promise.all([
    runner(specialistAAgent, plan.specialistATask).then((res) =>
      SpecialistOutputSchema.parse(res),
    ),
    runner(specialistBAgent, plan.specialistBTask).then((res) =>
      SpecialistOutputSchema.parse(res),
    ),
  ]);

  const synthesisInput = JSON.stringify({
    input,
    plan,
    specialistA,
    specialistB,
  });

  return SynthesizerOutputSchema.parse(
    await runner(synthesizerAgent, synthesisInput),
  );
}
