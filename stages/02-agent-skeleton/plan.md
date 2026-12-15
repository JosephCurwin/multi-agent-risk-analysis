# Plan: Stage 02 — Minimales Agent-Skeleton

## Dateien
- Geändert: `package.json`
- Geändert: `.env.example`
- Neu: `src/agents/runAgent.ts`
- Neu: `src/agents/orchestrator.ts`
- Neu: `tests/orchestrator.test.ts` (einziger neuer permanenter Core-Regressionstest)

## Schritte
1. `openai` (`@latest`) installieren und in `package.json` das `start`-Skript auf `node --env-file-if-exists=.env src/server.ts` erweitern.
2. In `.env.example` den Platzhalter `OPENAI_MODEL=your_openai_model_here` ergänzen.
3. `src/agents/runAgent.ts` erstellen: `AgentConfig`, `AgentRunner`, `createOpenAIClient(env)` (`timeout: 30_000`, `maxRetries: 1`, parst über `AgentEnvSchema` aus `stages/02-agent-skeleton/contract.ts`) und generisches `runAgent(client, agent, input, model)` auf Basis von `client.responses.parse` + `zodTextFormat` (wirft `Agent "<name>" returned no parsed output`, wenn `output_parsed` leer/null ist).
4. `src/agents/orchestrator.ts` erstellen: generische Platzhalter-Agent-Configs (`planner`, `specialistA`, `specialistB`, `synthesizer`) mit Schemas aus `stages/02-agent-skeleton/contract.ts` sowie `runOrchestration(input, runner)` (`Planner → Promise.all([specialistA, specialistB]) → Synthesizer`).
5. `tests/orchestrator.test.ts` (`node:test`) als permanenten Core-Regressionstest für `FR-001` mit injiziertem Mock-Runner erstellen (`FR-002` bis `FR-005` ohne permanente Testdatei per `node -e`).

## Proof-Zuordnung
- `FR-001` [Core] -> `node --test --test-name-pattern="FR-001" tests/orchestrator.test.ts`
- `FR-002` [Non-Core] -> `node -e` gegen `AgentEnvSchema.safeParse(...)`
- `FR-003` [Non-Core] -> `node -e` gegen `runAgent(...)` mit Fake-Client (`output_parsed: null`)
- `FR-004` [Non-Core] -> `node -e` gegen `zodTextFormat(...)` für alle 3 Output-Schemas
- `FR-005` [Non-Core] -> `node -e` gegen `.env.example` und `package.json`
- `FR-006` [Non-Core] -> `npx tsc --noEmit && npm test`
