import { buildApp } from "./app";
import env from "./utils/env";

const app = await buildApp();

app.listen({ host: env.HOST, port: env.PORT }, (err) => {
  if (err) {
    app.log.error(err);
    process.exit(1);
  }
});
