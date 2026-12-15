import { test } from "node:test";
import assert from "node:assert/strict";
import { runOrchestration } from "../src/agents/orchestrator.ts";
import type { AgentRunner } from "../src/agents/runAgent.ts";
import { SynthesizerOutputSchema } from "../stages/02-agent-skeleton/contract.ts";

test("FR-001: runOrchestration runs planner, 2 parallel specialists, and synthesizer", async () => {
  const events: string[] = [];

  const mockRunner: AgentRunner = async (agent, input) => {
    events.push(`start:${agent.name}`);

    if (agent.name === "planner") {
      events.push(`end:${agent.name}`);
      return agent.schema.parse({
        specialistATask: `taskA:${input}`,
        specialistBTask: `taskB:${input}`,
      });
    }

    if (agent.name === "specialist_a" || agent.name === "specialist_b") {
      await new Promise((resolve) => setTimeout(resolve, 10));
      events.push(`end:${agent.name}`);
      return agent.schema.parse({
        agentName: agent.name,
        output: `result:${input}`,
      });
    }

    if (agent.name === "synthesizer") {
      events.push(`end:${agent.name}`);
      return agent.schema.parse({
        finalOutput: `synthesized:${input}`,
      });
    }

    throw new Error(`Unexpected agent: ${agent.name}`);
  };

  const result = await runOrchestration("sample question", mockRunner);
  const parsed = SynthesizerOutputSchema.parse(result);

  assert.equal(events[0], "start:planner");
  assert.equal(events[1], "end:planner");
  assert.deepEqual(events.slice(2, 4), ["start:specialist_a", "start:specialist_b"]);
  assert.equal(events[6], "start:synthesizer");
  assert.equal(events[7], "end:synthesizer");
  assert.match(parsed.finalOutput, /result:taskA:sample question/);
  assert.match(parsed.finalOutput, /result:taskB:sample question/);
});
