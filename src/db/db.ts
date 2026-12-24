import { drizzle } from "drizzle-orm/node-postgres";
import env from "../utils/env";
import { relations } from "./relations";

const connectionString = `postgres://${env.POSTGRES_USER}:${env.POSTGRES_PASSWORD}@${env.POSTGRES_HOST}:${env.POSTGRES_PORT}/${env.POSTGRES_DB}`;
export const db = drizzle({
  connection: {
    connectionString,
  },
  relations: relations,
});
