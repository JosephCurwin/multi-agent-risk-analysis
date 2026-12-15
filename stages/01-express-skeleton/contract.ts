import { z } from "zod";

const portErrorMessage = "PORT must be an integer between 1 and 65535";

export const EnvSchema = z.object({
  PORT: z
    .string({ error: portErrorMessage })
    .trim()
    .regex(/^\d+$/, portErrorMessage)
    .transform((value) => Number(value))
    .pipe(
      z
        .number({ error: portErrorMessage })
        .int(portErrorMessage)
        .min(1, portErrorMessage)
        .max(65535, portErrorMessage),
    )
    .default(3000),
});

export const HealthResponseSchema = z.object({
  status: z.literal("ok", "status must be 'ok'"),
});

export type Env = z.infer<typeof EnvSchema>;
export type HealthResponse = z.infer<typeof HealthResponseSchema>;
