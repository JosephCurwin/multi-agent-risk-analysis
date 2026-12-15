import { EnvSchema } from "../stages/01-express-skeleton/contract.ts";
import { createLiveRiskRunner } from "./agents/riskAnalysis.ts";
import { createApp } from "./app.ts";

const env = EnvSchema.parse(process.env);
const runner = createLiveRiskRunner();
const app = createApp(runner);

app.listen(env.PORT, () => {
  console.log(`Server listening on http://localhost:${env.PORT}`);
});
