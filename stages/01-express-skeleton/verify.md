# Verify: Stage 01 — Express-Grundgerüst

| FR | Proof-Befehl | Beobachtete Ausgabe | Status |
| :--- | :--- | :--- | :--- |
| FR-001 [Core] | `node --test --test-name-pattern="FR-001" tests/health.test.ts` | `✔ FR-001: GET /health returns HTTP 200 with validated JSON body (59.612727ms)` — `tests 1, pass 1, fail 0` (Exit-Code 0) | PASS |
| FR-002 [Non-Core] | `node -e 'import assert from "node:assert/strict"; import { EnvSchema } from "./stages/01-express-skeleton/contract.ts"; const res = EnvSchema.parse({}); assert.deepEqual(res, { PORT: 3000 }); console.log(JSON.stringify(res));'` | `{"PORT":3000}` (Exit-Code 0) | PASS |
| FR-003 [Non-Core] | `node -e 'import assert from "node:assert/strict"; import { EnvSchema } from "./stages/01-express-skeleton/contract.ts"; for (const p of ["abc", "0", "70000", ""]) { const r = EnvSchema.safeParse({ PORT: p }); assert.equal(r.success, false); assert.equal(r.error.issues[0]?.message, "PORT must be an integer between 1 and 65535"); } console.log("rejected 4/4 invalid PORTs");'` | `rejected 4/4 invalid PORTs` (Exit-Code 0) | PASS |
| FR-004 [Non-Core] | `npx tsc --noEmit` | Keine Ausgabe (Exit-Code 0) | PASS |
