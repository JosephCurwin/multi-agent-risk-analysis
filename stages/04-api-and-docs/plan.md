# Plan: Stage 04 — API-Endpunkt (`POST /analyze`), Timeout-Fix & `README.md`

## Dateien
- Geändert: `src/agents/runAgent.ts` (`timeout: 90_000`)
- Geändert: `src/app.ts` (`createApp(runner?)`, `POST /analyze`, JSON-Parse- & Error-Middleware)
- Geändert: `src/server.ts` (`createLiveRiskRunner()` beim Start erstellen und an `createApp(runner)` übergeben)
- Neu: `tests/analyze.test.ts` (permanenter Core-Integrationstest für `POST /analyze`)
- Neu: `README.md`

## Schritte
1. `timeout` in `src/agents/runAgent.ts` auf `90_000` ms erhöhen.
2. `src/app.ts` um `POST /analyze` erweitern: `AnalyzeRequestSchema.safeParse(req.body)` → `400`, `runRiskAnalysis(question, runner)` → `200`, zentrales Error-Handling (`SyntaxError` → `400`, `APIConnectionTimeoutError` → `504`, `APIError`/`APIConnectionError` → `502`, sonst `500`) validiert über `ApiErrorResponseSchema`.
3. `src/server.ts` aktualisieren: `createLiveRiskRunner()` beim Start instanziieren (Fail-Fast bei fehlendem `OPENAI_API_KEY`/`OPENAI_MODEL`) und an `createApp(runner)` übergeben.
4. `tests/analyze.test.ts` als permanenten Core-Integrationstest für `FR-001` erstellen (offline mit Mock-Runner).
5. Prägnante `README.md` erstellen (streng an `TASK.md` orientiert + kurze `stages/`-Übersicht).

## Proof-Zuordnung
- `FR-001` [Core] -> `node --test --test-name-pattern="FR-001" tests/analyze.test.ts`
- `FR-002` [Non-Core] -> `node -e` gegen `createOpenAIClient(...)`
- `FR-003` [Non-Core] -> `node -e` gegen `README.md`
- `FR-004` [Non-Core] -> `npx tsc --noEmit && npm test`
