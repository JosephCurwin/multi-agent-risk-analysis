import { test } from "node:test";
import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { createApp } from "../src/app.ts";
import { HealthResponseSchema } from "../stages/01-express-skeleton/contract.ts";

test("FR-001: GET /health returns HTTP 200 with validated JSON body", async (t) => {
  const app = createApp();
  const server = await new Promise<ReturnType<typeof app.listen>>((resolve) => {
    const instance = app.listen(0, () => resolve(instance));
  });

  t.after(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  });

  const address = server.address() as AddressInfo;
  const response = await fetch(`http://127.0.0.1:${address.port}/health`);

  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /application\/json/);

  const rawBody: unknown = await response.json();
  const parsed = HealthResponseSchema.parse(rawBody);
  assert.deepEqual(parsed, { status: "ok" });
});
