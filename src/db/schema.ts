import {
  boolean,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

export const usersTable = pgTable("users", {
  id: uuid().primaryKey().defaultRandom(),
  display_name: text().notNull().unique(),
  real_name: text().notNull(),
  email: text().notNull(),
  emailVerified: boolean().notNull().default(false),
  profile_picture_url: text(),
  created_at: timestamp().notNull().defaultNow(),
  updated_at: timestamp().notNull().defaultNow(),
});

export const passwordsTable = pgTable("passwords", {
  user_id: uuid()
    .primaryKey()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  password_hash: text().notNull(),
  created_at: timestamp().notNull().defaultNow(),
  updated_at: timestamp().notNull().defaultNow(),
});

export const identityTable = pgTable(
  "identity",
  {
    user_id: uuid()
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    provider_str: text().notNull().unique(),
    provider_account_id: text().notNull(),
    created_at: timestamp().notNull().defaultNow(),
    updated_at: timestamp().notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.user_id, table.provider_str] })],
);

export const sessionsTable = pgTable("sessions", {
  token: text().primaryKey(),
  user_id: uuid()
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  expires_at: timestamp().notNull(),
  created_at: timestamp().notNull().defaultNow(),
});

export const rememberMeTable = pgTable("rememberMe", {
  refreshToken: text().primaryKey(),
  user_id: uuid()
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  expires_at: timestamp().notNull(),
  created_at: timestamp().notNull().defaultNow(),
});
