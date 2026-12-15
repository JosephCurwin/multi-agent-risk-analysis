# Verify: Stage 04 — API-Endpunkt (`POST /analyze`), Timeout-Fix & `README.md`

*(Unabhängig verifiziert durch 3 separate Prüfagenten im frischen Kontext: Stage-04-Proof-Verifier, Live-E2E-API-Tester auf `gpt-6.1-terra` und `TASK.md`-Compliance-Reviewer.)*

| FR | Proof-Befehl | Beobachtete Ausgabe | Status |
| :--- | :--- | :--- | :--- |
| FR-001 [Core] | `node --test --test-name-pattern="FR-001" tests/analyze.test.ts` | `✔ FR-001: POST /analyze handles completed, needs_clarification, 400 validation/JSON errors, and 504 timeouts (94.573435ms)` — `tests 1, pass 1, fail 0` (Exit-Code 0) | PASS |
| FR-002 [Non-Core] | `node -e 'import assert from "node:assert/strict"; import { createOpenAIClient } from "./src/agents/runAgent.ts"; const c = createOpenAIClient({ OPENAI_API_KEY: "test-key", OPENAI_MODEL: "gpt-6.1-terra" }); assert.equal(c.timeout, 90_000); assert.equal(c.maxRetries, 1); console.log("client timeout=90000 maxRetries=1 ok");'` | `client timeout=90000 maxRetries=1 ok` (Exit-Code 0) | PASS |
| FR-003 [Non-Core] | `node -e 'import assert from "node:assert/strict"; import fs from "node:fs"; const md = fs.readFileSync("README.md", "utf8"); for (const kw of ["Setup", "How to Run", "POST /analyze", "How It Works", "stages/", "verify.md"]) { assert.ok(md.includes(kw), \`Missing section/keyword: \${kw}\`); } console.log("README sections ok");'` | `README sections ok` (Exit-Code 0) | PASS |
| FR-004 [Non-Core] | `npx tsc --noEmit && npm test` | `tsc --noEmit` fehlerfrei; `npm test` alle permanenten Core-Tests bestanden (Exit-Code 0) | PASS |
| Live E2E (`gpt-6.1-terra`) | `POST /analyze` über 6 Live-Szenarien + `GET /health` + `400`-Check | `6/6` Live-Szenarien PASS (`task_canonical`, `de_audit_pilot`, `german_legal`, `vague_cfo`, `conflicting_ma`, `prompt_injection`), `0` Timeouts, `0` Bleed-Through | PASS |
