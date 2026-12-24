import { defineRelations } from "drizzle-orm";
import * as schema from "./schema";

export const relations = defineRelations(schema, (r) => ({
  passwordsTable: {
    user: r.one.usersTable({
      from: r.passwordsTable.user_id,
      to: r.usersTable.id,
    }),
  },
  identityTable: {
    user: r.one.usersTable({
      from: r.identityTable.user_id,
      to: r.usersTable.id,
    }),
  },
  sessionsTable: {
    user: r.one.usersTable({
      from: r.sessionsTable.user_id,
      to: r.usersTable.id,
    }),
  },
  rememberMeTable: {
    user: r.one.usersTable({
      from: r.rememberMeTable.user_id,
      to: r.usersTable.id,
    }),
  },
}));
