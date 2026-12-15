import { test } from "node:test";
import assert from "node:assert/strict";
import { runRiskAnalysis } from "../src/agents/riskAnalysis.ts";
import type { AgentRunner } from "../src/agents/runAgent.ts";

test("FR-001: runRiskAnalysis executes planner -> 3 parallel specialists -> synthesizer on ready and short-circuits on needs_clarification", async () => {
  const readyEvents: string[] = [];

  const readyRunner: AgentRunner = async (agent) => {
    readyEvents.push(`start:${agent.name}`);

    if (agent.name === "planner_decision") {
      readyEvents.push(`end:${agent.name}`);
      return agent.schema.parse({
        status: "ready",
        reason: "Clear document-review workflow.",
        contradictionsOrGaps: [],
        clarifyingQuestions: [],
        subtasks: {
          technicalTask: "Assess parsing and grounding.",
          securityComplianceTask: "Assess permissions and prompt injection.",
          adoptionChangeTask: "Assess human review and oversight.",
        },
      });
    }

    if (agent.name.startsWith("specialist_")) {
      await new Promise((resolve) => setTimeout(resolve, 10));
      readyEvents.push(`end:${agent.name}`);
      const domain =
        agent.name === "specialist_technical"
          ? "technical"
          : agent.name === "specialist_security_compliance"
            ? "security_compliance"
            : "adoption_change";
      return agent.schema.parse({
        domain,
        risks: [
          {
            title: `${domain} risk`,
            description: `${domain} cause -> business impact`,
            severity: "high",
            mitigation: `${domain} mitigation`,
          },
        ],
        openQuestions: [
          { question: `Question for ${domain}?`, targetStakeholder: "Owner" },
        ],
      });
    }

    if (agent.name === "final_risk_report") {
      readyEvents.push(`end:${agent.name}`);
      return agent.schema.parse({
        summary:
          "Proceed with a gated pilot only after completing pre-pilot security, technical, and oversight controls.",
        keyRisks: [
          {
            id: "R1",
            title: "Parsing omissions",
            domain: "technical",
            severity: "high",
            description: "Poor OCR -> missed clauses.",
          },
          {
            id: "R2",
            title: "Prompt injection",
            domain: "security_compliance",
            severity: "high",
            description: "Hidden instructions -> suppressed flags.",
          },
          {
            id: "R3",
            title: "Automation bias",
            domain: "adoption_change",
            severity: "medium",
            description: "Rubber-stamping -> wrong sign-off.",
          },
        ],
        recommendedMitigations: [
          {
            action: "Add abstention hooks and prompt-injection defenses",
            addressesRiskIds: ["R1", "R2"],
            owner: "AI Engineering & IT Security",
            timing: "pre_pilot",
          },
          {
            action: "Require mandatory reviewer checklist",
            addressesRiskIds: ["R3"],
            owner: "Business Unit Lead",
            timing: "during_pilot",
          },
        ],
        openQuestions: [
          {
            question: "Which document classes are in scope?",
            targetStakeholder: "DPO",
          },
        ],
        resolvedOverlapsOrContradictions: [
          "Balanced strict abstention against reviewer workload via manual fallback.",
        ],
      });
    }

    throw new Error(`Unexpected agent: ${agent.name}`);
  };

  const completed = await runRiskAnalysis(
    "We want to introduce an internal AI assistant for document review.",
    readyRunner,
  );

  assert.equal(completed.status, "completed");
  assert.equal(completed.specialistOutputs.length, 3);
  assert.equal(readyEvents[0], "start:planner_decision");
  assert.equal(readyEvents[1], "end:planner_decision");
  assert.deepEqual(readyEvents.slice(2, 5), [
    "start:specialist_technical",
    "start:specialist_security_compliance",
    "start:specialist_adoption_change",
  ]);
  assert.equal(readyEvents[8], "start:final_risk_report");
  assert.equal(readyEvents[9], "end:final_risk_report");

  const clarifyCalls: string[] = [];
  const clarifyRunner: AgentRunner = async (agent) => {
    clarifyCalls.push(agent.name);
    return agent.schema.parse({
      status: "needs_clarification",
      reason: "Too vague.",
      contradictionsOrGaps: ["Missing workflow and data scope."],
      clarifyingQuestions: ["Which specific workflow should AI support?"],
      subtasks: null,
    });
  };

  const clarified = await runRiskAnalysis("Use AI everywhere.", clarifyRunner);
  assert.equal(clarified.status, "needs_clarification");
  assert.deepEqual(clarifyCalls, ["planner_decision"]);
});
