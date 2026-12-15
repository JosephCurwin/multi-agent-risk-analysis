# Plan: Stage 03 — Multi-Agent-Risikoanalyse (Fachlogik & gehärtete Prompts)

## Dateien
- Geändert: `src/agents/runAgent.ts` (optionales `reasoningEffort` an `client.responses.parse` durchreichen)
- Neu: `src/agents/prompts/planner.ts` (6-Layer-Planner-System-Prompt)
- Neu: `src/agents/prompts/specialists.ts` (3 domänenspezifische Specialist-System-Prompts)
- Neu: `src/agents/prompts/synthesizer.ts` (6-Layer-Synthesizer-System-Prompt)
- Neu: `src/agents/riskAnalysis.ts` (`runRiskAnalysis`, `createLiveRiskRunner`, `validateReportIntegrity`, `validateClarificationResult`)
- Neu: `tests/riskAnalysis.test.ts` (einziger neuer permanenter Core-Regressionstest für `FR-001`)

## Schritte
1. `src/agents/runAgent.ts` um optionales `reasoningEffort?: "none" | "low" | "medium" | "high" | "xhigh" | "max"` in `AgentConfig` erweitern und als `reasoning: { effort }` an `client.responses.parse(...)` weitergeben (kein `temperature` bei aktivem Reasoning).
2. `src/agents/prompts/planner.ts`, `src/agents/prompts/specialists.ts` und `src/agents/prompts/synthesizer.ts` mit den in Eval v2 (8/8) verifizierten 6-Layer-Prompts anlegen (domänenneutral, Anti-Injection, Cause → Impact, 0 erfundene Zitate, prägnant ohne Text-Wall).
3. `src/agents/riskAnalysis.ts` erstellen:
   - `validateReportIntegrity(report)` & `validateClarificationResult(result)` als deterministisches Output-Gate vor jeder Rückgabe (Substanz, Anti-Text-Wall, 100 % Referential Integrity, Abdeckung aller `high`-Risiken).
   - `runRiskAnalysis(question, runner)`: Planner (`low`) → bei `needs_clarification` Frühabbruch; bei `ready` 3 Specialists parallel via `Promise.all` (`low`) → Synthesizer (`medium`) → Output-Gate.
   - `createLiveRiskRunner(options?)`: bindet `createOpenAIClient` + `runAgent` an `OPENAI_MODEL` (oder explizit übergebenes `model`).
4. `tests/riskAnalysis.test.ts` (`node:test`) als permanenten Core-Regressionstest für `FR-001` (beide Pfade: `completed` + `needs_clarification`, offline gemockt) erstellen.

## Proof-Zuordnung
- `FR-001` [Core] -> `node --test --test-name-pattern="FR-001" tests/riskAnalysis.test.ts`
- `FR-002` [Non-Core] -> `node -e` gegen `validateReportIntegrity` & `validateClarificationResult`
- `FR-003` [Non-Core] -> `node -e` gegen `zodTextFormat` für alle 3 Stage-03-Schemas
- `FR-004` [Non-Core] -> `node -e` gegen `runAgent` mit `reasoningEffort: "low"`
- `FR-005` [Non-Core / Live] -> `node --env-file=.env -e` Live-Smoke auf `gpt-6.1-terra` (Clear + Vague)
- `FR-006` [Non-Core] -> `npx tsc --noEmit && npm test`
