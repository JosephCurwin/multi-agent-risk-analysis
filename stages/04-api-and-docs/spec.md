# Stage 04: API-Endpunkt (`POST /analyze`), Timeout-Fix & `README.md`

**Ziel:** `POST /analyze` in die Express-5-App integrieren (mit Validierung & Fehler-Mapping), das OpenAI-Client-Timeout in `src/agents/runAgent.ts` auf `90_000` ms erhöhen und eine prägnante `README.md` (Setup, Ausführung, Design-Entscheidungen, AI-Transparenz, Stage-Übersicht) erstellen.
**Out of Scope:** Frontend, Authentifizierung, Persistenz/Datenbank, Docker/Deployment-Skripte.
**Contract:** `stages/04-api-and-docs/contract.ts`

## Requirements
- **FR-001 [Core]:** Wenn `POST /analyze` aufgerufen wird -> Validiert der Endpunkt `{ question }` gegen `AnalyzeRequestSchema` (`400` bei ungültigem Input oder kaputtem JSON), führt `runRiskAnalysis` aus und liefert HTTP `200` mit `AnalyzeResponseSchema` (`completed` oder `needs_clarification`), bzw. `504` bei Timeout, `502` bei Upstream-API-Fehler und `500` bei Output-Gate-/internem Fehler.
  - **Proof:** `node --test --test-name-pattern="FR-001" tests/analyze.test.ts`
- **FR-002 [Non-Core]:** `createOpenAIClient` in `src/agents/runAgent.ts` nutzt `timeout: 90_000` ms und `maxRetries: 1`.
  - **Proof:** `node -e 'import assert from "node:assert/strict"; import { createOpenAIClient } from "./src/agents/runAgent.ts"; const c = createOpenAIClient({ OPENAI_API_KEY: "test-key", OPENAI_MODEL: "gpt-6.1-terra" }); assert.equal(c.timeout, 90_000); assert.equal(c.maxRetries, 1); console.log("client timeout=90000 maxRetries=1 ok");'`
- **FR-003 [Non-Core]:** `README.md` dokumentiert Setup, Ausführung (`npm start`, `curl`, `npm test`), ASCII-Flowchart der Agenten-Orchestrierung und die Stage-Backtracing-Übersicht (`stages/`).
  - **Proof:** `node -e 'import assert from "node:assert/strict"; import fs from "node:fs"; const md = fs.readFileSync("README.md", "utf8"); for (const kw of ["Setup", "How to Run", "POST /analyze", "How It Works", "stages/", "verify.md"]) { assert.ok(md.includes(kw), `Missing section/keyword: ${kw}`); } console.log("README sections ok");'`
- **FR-004 [Non-Core]:** Typprüfung und alle permanenten Core-Regressionstests bestehen fehlerfrei.
  - **Proof:** `npx tsc --noEmit && npm test`
