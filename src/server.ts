import { EnvSchema } from "../stages/01-express-skeleton/contract.ts";
import { createApp } from "./app.ts";

const env = EnvSchema.parse(process.env);
const app = createApp();

app.listen(env.PORT, () => {
  console.log(`Server listening on http://localhost:${env.PORT}`);
});
