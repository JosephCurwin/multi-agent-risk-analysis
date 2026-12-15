# Plan: Stage 01 — Express-Grundgerüst

## Dateien
- Neu: `package.json`
- Neu: `tsconfig.json`
- Neu: `src/app.ts`
- Neu: `src/server.ts`
- Neu: `tests/health.test.ts` (einziger permanenter Core-Regressionstest)

## Schritte
1. `package.json` (ESM `"type": "module"`, Scripts `start`, `test`, `typecheck`) anlegen und minimale Pakete installieren (`express@5`, `zod`, sowie als Dev-Dependencies `typescript`, `@types/express@5`, `@types/node`).
2. `tsconfig.json` für strikte Typprüfung (`noEmit: true`, `allowImportingTsExtensions: true`, `module: "NodeNext"`, `strict: true`) kompatibel zu nativem Node-22-TypeScript anlegen.
3. `src/app.ts` erstellen: `createApp()` richtet Express inkl. `express.json()` und `GET /health` ein und validiert die Antwort direkt über `HealthResponseSchema` aus `stages/01-express-skeleton/contract.ts`.
4. `src/server.ts` erstellen: parst `process.env` direkt über `EnvSchema` aus `stages/01-express-skeleton/contract.ts` und startet den Server auf `env.PORT`.
5. `tests/health.test.ts` (`node:test`) als permanenten Core-Regressionstest für `FR-001` erstellen (`FR-002` und `FR-003` werden ohne permanente Testdatei per `node -e` verifiziert).

## Proof-Zuordnung
- `FR-001` [Core] -> `node --test --test-name-pattern="FR-001" tests/health.test.ts`
- `FR-002` [Non-Core] -> `node -e` gegen `EnvSchema.parse({})`
- `FR-003` [Non-Core] -> `node -e` gegen `EnvSchema.safeParse({ PORT })`
- `FR-004` [Non-Core] -> `npx tsc --noEmit`
