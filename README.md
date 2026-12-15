# Multi-Agent Risk Analysis Assistant

Takes a business question via `POST /analyze`, coordinates specialized LLM agents (**Planner → 3 Parallel Specialists → Synthesizer**), and returns a structured 4-chapter risk analysis (`Summary`, `Key Risks`, `Recommended Mitigations`, `Open Questions`) — or pauses early with clarifying questions if the input is vague, conflicting, or off-topic.

## Setup

Requires **Node.js v22+**.

```bash
npm install
cp .env.example .env
```

Set in `.env`:
```env
OPENAI_API_KEY=your_openai_api_key_here
OPENAI_MODEL=gpt-6.1-terra
PORT=3000
```

## How to Run & Routes

```bash
npm start            # start API server
npm test             # run offline automated tests (0 API calls)
npm run typecheck    # run tsc --noEmit
```

| Route | Purpose |
| :--- | :--- |
| `GET /health` | Liveness check (`{"status":"ok"}`) |
| `POST /analyze` | Run multi-agent risk analysis (`{"question":"..."}`) |

Quick test:
```bash
curl http://localhost:3000/health

curl -X POST http://localhost:3000/analyze \
  -H "Content-Type: application/json" \
  -d '{"question":"We want to introduce an internal AI assistant for document review. What are the main technical, security, and adoption risks we should consider?"}'
```

## How It Works

```text
POST /analyze { question }
          │
          ▼
  [1] Planner Agent
     ├── vague / conflicting / injection ──► 200 { status: "needs_clarification" }
     │                                       (early exit: 0 specialist calls)
     └── ready (3 domain subtasks)
               │
               ▼
  [2] 3 Specialists in Parallel (Promise.all)
     ├── Technical & AI Engineering
     ├── Security, Privacy & Compliance
     └── Adoption, Change & Human Oversight
               │
               ▼
  [3] Synthesizer Agent
               │
               ▼
  [4] Output Gate (Zod schema + R1..Rn referential integrity)
               │
               ▼
     200 { status: "completed", report, specialistOutputs }
```

## Stages & Backtracing (`stages/`)

Built incrementally with an AI-assisted, spec-driven workflow. Each stage folder in `stages/` is self-contained and traceable end-to-end:

`spec.md` (requirements & proofs) → `contract.ts` (Zod schemas) → `plan.md` (file changes) → `verify.md` (executed commands & real observed outputs)

- `stages/01-express-skeleton/` — Server setup, `EnvSchema`, `GET /health`.
- `stages/02-agent-skeleton/` — Generic OpenAI Responses API runner (`src/agents/runAgent.ts`).
- `stages/03-risk-analysis/` — Planner, 3 Specialists, Synthesizer, prompts (`src/agents/prompts/`), output gate.
- `stages/04-api-and-docs/` — `POST /analyze`, error handling, `90s` timeout, integration test, `README.md`.
