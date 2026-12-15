import { test } from "node:test";
import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import OpenAI from "openai";
import { createApp } from "../src/app.ts";
import type { AgentRunner } from "../src/agents/runAgent.ts";
import {
  AnalyzeResponseSchema,
  ApiErrorResponseSchema,
} from "../stages/04-api-and-docs/contract.ts";

async function startTestServer(runner?: AgentRunner) {
  const app = createApp(runner);
  const server = await new Promise<ReturnType<typeof app.listen>>((resolve) => {
    const instance = app.listen(0, () => resolve(instance));
  });
  const address = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${address.port}`;
  const close = () =>
    new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  return { baseUrl, close };
}

test("FR-001: POST /analyze handles completed, needs_clarification, 400 validation/JSON errors, and 504 timeouts", async (t) => {
  const mockRunner: AgentRunner = async (agent, input) => {
    if (input.includes("TIMEOUT")) {
      throw new OpenAI.APIConnectionTimeoutError();
    }
    if (input.includes("VAGUE")) {
      return agent.schema.parse({
        status: "needs_clarification",
        reason: "Missing workflow and data context.",
        contradictionsOrGaps: ["No concrete workflow specified."],
        clarifyingQuestions: ["Which specific workflow should AI support?"],
        subtasks: null,
      });
    }
    if (agent.name === "planner_decision") {
      return agent.schema.parse({
        status: "ready",
        reason: "Clear document review initiative.",
        contradictionsOrGaps: [],
        clarifyingQuestions: [],
        subtasks: {
          technicalTask: "Technical task",
          securityComplianceTask: "Security task",
          adoptionChangeTask: "Adoption task",
        },
      });
    }
    if (agent.name.startsWith("specialist_")) {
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
            description: `${domain} cause -> impact`,
            severity: "high",
            mitigation: `${domain} mitigation`,
          },
        ],
        openQuestions: [
          { question: `${domain} question?`, targetStakeholder: "Owner" },
        ],
      });
    }
    return agent.schema.parse({
      summary:
        "Proceed with a gated pilot only after completing mandatory pre-pilot security and oversight controls.",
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
          description: "Rubber-stamping -> flawed sign-off.",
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
          action: "Require reviewer verification checklist",
          addressesRiskIds: ["R3"],
          owner: "Business Unit Lead",
          timing: "during_pilot",
        },
      ],
      openQuestions: [
        { question: "Which data classes are in scope?", targetStakeholder: "DPO" },
      ],
      resolvedOverlapsOrContradictions: [
        "Balanced strict abstention thresholds against reviewer workload.",
      ],
    });
  };

  const { baseUrl, close } = await startTestServer(mockRunner);
  t.after(close);

  // 1. Happy path -> 200 completed
  const okRes = await fetch(`${baseUrl}/analyze`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      question: "We want an internal AI assistant for document review.",
    }),
  });
  assert.equal(okRes.status, 200);
  const okBody = AnalyzeResponseSchema.parse(await okRes.json());
  assert.equal(okBody.status, "completed");

  // 2. Clarification path -> 200 needs_clarification
  const vagueRes = await fetch(`${baseUrl}/analyze`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ question: "VAGUE request" }),
  });
  assert.equal(vagueRes.status, 200);
  const vagueBody = AnalyzeResponseSchema.parse(await vagueRes.json());
  assert.equal(vagueBody.status, "needs_clarification");

  // 3. Invalid payload -> 400
  const invalidRes = await fetch(`${baseUrl}/analyze`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ question: "   " }),
  });
  assert.equal(invalidRes.status, 400);
  const invalidBody = ApiErrorResponseSchema.parse(await invalidRes.json());
  assert.equal(invalidBody.error, "Invalid request payload");

  // 4. Malformed JSON -> 400
  const badJsonRes = await fetch(`${baseUrl}/analyze`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{not-json",
  });
  assert.equal(badJsonRes.status, 400);
  const badJsonBody = ApiErrorResponseSchema.parse(await badJsonRes.json());
  assert.equal(badJsonBody.error, "Invalid JSON body");

  // 5. Upstream timeout -> 504
  const timeoutRes = await fetch(`${baseUrl}/analyze`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ question: "TIMEOUT trigger" }),
  });
  assert.equal(timeoutRes.status, 504);
  const timeoutBody = ApiErrorResponseSchema.parse(await timeoutRes.json());
  assert.equal(timeoutBody.error, "Upstream LLM request timed out");
});
