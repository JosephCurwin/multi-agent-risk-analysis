# Stage 01: Express-Grundgerüst

**Ziel:** Minimales Express-5-Grundgerüst mit nativem Node-22-TypeScript, Zod-v4-Validierung (`EnvSchema`, `HealthResponseSchema`) und `GET /health`-Endpunkt bereitstellen.
**Out of Scope:** Weitere API-Endpunkte, LLM- oder Agenten-Logik, Persistenz, Authentifizierung, Frontend, zusätzliche Build- oder Bundler-Tools.
**Contract:** `stages/01-express-skeleton/contract.ts`

## Requirements
- **FR-001 [Core]:** Wenn `GET /health` aufgerufen wird -> Antwortet der Server mit HTTP-Status `200`, `Content-Type: application/json` und dem gegen `HealthResponseSchema` validierten JSON-Body `{ "status": "ok" }`.
  - **Proof:** `node --test --test-name-pattern="FR-001" tests/health.test.ts`
- **FR-002 [Non-Core]:** Wenn `PORT` nicht gesetzt ist -> Liefert `EnvSchema.parse({})` den Standardwert `{ PORT: 3000 }`.
  - **Proof:** `node -e 'import assert from "node:assert/strict"; import { EnvSchema } from "./stages/01-express-skeleton/contract.ts"; const res = EnvSchema.parse({}); assert.deepEqual(res, { PORT: 3000 }); console.log(JSON.stringify(res));'`
- **FR-003 [Non-Core]:** Wenn `PORT` ungültig ist (`"abc"`, `"0"`, `"70000"`, `""`) -> Schlägt `EnvSchema.safeParse({ PORT })` fehl und liefert die englische Fehlermeldung `"PORT must be an integer between 1 and 65535"`.
  - **Proof:** `node -e 'import assert from "node:assert/strict"; import { EnvSchema } from "./stages/01-express-skeleton/contract.ts"; for (const p of ["abc", "0", "70000", ""]) { const r = EnvSchema.safeParse({ PORT: p }); assert.equal(r.success, false); assert.equal(r.error.issues[0]?.message, "PORT must be an integer between 1 and 65535"); } console.log("rejected 4/4 invalid PORTs");'`
- **FR-004 [Non-Core]:** Wenn die TypeScript-Typprüfung ausgeführt wird -> Meldet `tsc --noEmit` keine Fehler für Quellcode, Tests und `contract.ts`.
  - **Proof:** `npx tsc --noEmit`
