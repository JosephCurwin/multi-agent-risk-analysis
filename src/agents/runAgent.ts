import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import type { z } from "zod";
import {
  AgentEnvSchema,
  type AgentEnv,
} from "../../stages/02-agent-skeleton/contract.ts";

export type ReasoningEffort = "none" | "low" | "medium" | "high" | "xhigh" | "max";

export interface AgentConfig<T extends z.ZodObject<z.ZodRawShape>> {
  name: string;
  instructions: string;
  schema: T;
  reasoningEffort?: ReasoningEffort;
}

export type AgentRunner = <T extends z.ZodObject<z.ZodRawShape>>(
  agent: AgentConfig<T>,
  input: string,
) => Promise<z.infer<T>>;

export interface ResponsesParseClient {
  responses: {
    parse: OpenAI["responses"]["parse"];
  };
}

export function loadAgentEnv(env: NodeJS.ProcessEnv = process.env): AgentEnv {
  return AgentEnvSchema.parse(env);
}

export function createOpenAIClient(env: AgentEnv): OpenAI {
  return new OpenAI({
    apiKey: env.OPENAI_API_KEY,
    timeout: 90_000,
    maxRetries: 1,
  });
}

export async function runAgent<T extends z.ZodObject<z.ZodRawShape>>(
  client: ResponsesParseClient,
  agent: AgentConfig<T>,
  input: string,
  model: string,
): Promise<z.infer<T>> {
  const response = await client.responses.parse({
    model,
    instructions: agent.instructions,
    input,
    ...(agent.reasoningEffort
      ? { reasoning: { effort: agent.reasoningEffort } }
      : {}),
    text: { format: zodTextFormat(agent.schema, agent.name) },
  });

  if (response.output_parsed == null) {
    throw new Error(`Agent "${agent.name}" returned no parsed output`);
  }

  return agent.schema.parse(response.output_parsed);
}
