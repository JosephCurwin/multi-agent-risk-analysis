# Verify: Stage 03 — Multi-Agent-Risikoanalyse (Fachlogik & gehärtete Prompts)

*(Unabhängig verifiziert durch einen separaten Verifier-Agenten im frischen Kontext — keine Abweichungen zwischen `spec.md`, `contract.ts` und Implementierung festgestellt.)*

| FR | Proof-Befehl | Beobachtete Ausgabe | Status |
| :--- | :--- | :--- | :--- |
| FR-001 [Core] | `node --test --test-name-pattern="FR-001" tests/riskAnalysis.test.ts` | `✔ FR-001: runRiskAnalysis executes planner -> 3 parallel specialists -> synthesizer on ready and short-circuits on needs_clarification (18.016343ms)` — `tests 1, pass 1, fail 0` (Exit-Code 0) | PASS |
| FR-002 [Non-Core] | `node -e 'import assert from "node:assert/strict"; import { validateReportIntegrity, validateClarificationResult } from "./src/agents/riskAnalysis.ts"; ...'` | `output gate checks ok` (Exit-Code 0) | PASS |
| FR-003 [Non-Core] | `node -e 'import assert from "node:assert/strict"; import { zodTextFormat } from "openai/helpers/zod"; ...'` | `zodTextFormat ok for 3/3 stage-03 schemas` (Exit-Code 0) | PASS |
| FR-004 [Non-Core] | `node -e 'import assert from "node:assert/strict"; import { runAgent } from "./src/agents/runAgent.ts"; ...'` | `reasoning effort forwarded ok` (Exit-Code 0) | PASS |
| FR-005 [Non-Core / Live `gpt-6.1-terra`] | `node --env-file=.env -e 'import assert from "node:assert/strict"; import { createLiveRiskRunner, runRiskAnalysis } from "./src/agents/riskAnalysis.ts"; ...'` | `{"clear":"completed","risks":8,"vague":"needs_clarification"}` (Exit-Code 0) | PASS |
| FR-006 [Non-Core] | `npx tsc --noEmit && npm test` | `tsc --noEmit` fehlerfrei; `npm test`: `tests 3, pass 3, fail 0` (`health.test.ts`, `orchestrator.test.ts`, `riskAnalysis.test.ts`, Exit-Code 0) | PASS |
