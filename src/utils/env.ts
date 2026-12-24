import { Type } from "typebox";
import { Value } from "typebox/value";

const localEnvValues = Type.Object(
  {
    // SERVER
    HOST: Type.String(),
    PORT: Type.Number(),

    // POSTGRES
    POSTGRES_USER: Type.String({ minLength: 1 }),
    POSTGRES_PASSWORD: Type.String({ minLength: 1 }),
    POSTGRES_HOST: Type.String({ minLength: 1 }),
    POSTGRES_PORT: Type.String({ minLength: 1 }),
    POSTGRES_DB: Type.String({ minLength: 1 }),

    // COOKIES
    COOKIE_SECRET: Type.String({ minLength: 1 }),

    // SESSIONS
    SESSION_TOKEN_EXPIRATION_DAYS: Type.Number(),
    REFRESH_TOKEN_EXPIRATION_DAYS: Type.Number(),
  },
  { additionalProperties: false },
);

type LocalEnvType = Type.Static<typeof localEnvValues>;

const cleanedEnv = Value.Clean(localEnvValues, { ...Bun.env });
const convertedEnv = Value.Convert(localEnvValues, cleanedEnv);

if (!Value.Check(localEnvValues, convertedEnv)) {
  const errors = [...Value.Errors(localEnvValues, convertedEnv)];
  throw new Error(
    `Invalid environment variables:\n${errors.map((e) => `  ${e.instancePath || "/"}: ${e.message}`).join("\n")}`,
  );
}

export default convertedEnv as LocalEnvType;
