import type { FastifyPluginAsyncTypebox } from "@fastify/type-provider-typebox";
import * as argon2 from "argon2";
import { Type } from "typebox";
import { db } from "../../../../../db/db";
import { passwordsTable, usersTable } from "../../../../../db/schema";
import { userDTO } from "../../../../../models/models";
import { TOKEN_ERROR, setupCookies } from "../../../../../utils/tokens";

export const routes: FastifyPluginAsyncTypebox = async (app) => {
  app.post(
    "/email-password",
    {
      schema: {
        response: {
          201: Type.Object({
            user: userDTO,
          }),
          400: Type.Object({
            error: Type.String(),
          }),
          500: Type.Object({
            error: Type.String(),
          }),
        },
        body: Type.Object({
          email: Type.String({ format: "email" }),
          display_name: Type.String(),
          real_name: Type.String(),
          password: Type.String(),
          rememberMe: Type.Boolean(),
        }),
      },
    },
    async (request, reply) => {
      const existingEmail = await db.query.usersTable.findFirst({
        where: {
          email: request.body.email,
        },
      });

      if (existingEmail) {
        return reply
          .status(400)
          .send({ error: "User with this email already exists" });
      }

      const existingDisplayName = await db.query.usersTable.findFirst({
        where: {
          display_name: request.body.display_name,
        },
      });

      if (existingDisplayName) {
        return reply
          .status(400)
          .send({ error: "User with this display name already exists" });
      }

      const passwordHash = await argon2.hash(request.body.password);

      const newUser = await db.transaction(async (tx) => {
        const [createdUser] = await tx
          .insert(usersTable)
          .values({
            display_name: request.body.display_name,
            real_name: request.body.real_name,
            email: request.body.email,
          })
          .returning();

        if (!createdUser) {
          throw new Error("Failed to create user");
        }

        const [passwordResponse] = await tx
          .insert(passwordsTable)
          .values({
            password_hash: passwordHash,
            user_id: createdUser.id,
          })
          .returning();

        if (!passwordResponse) {
          throw new Error("Failed to create password");
        }

        return createdUser;
      });

      const result = await setupCookies(
        reply,
        newUser.id,
        request.body.rememberMe,
      );

      if (!result.ok) {
        switch (result.error) {
          case TOKEN_ERROR.SESSION_TOKEN_GEN_FAIL:
            app.log.error("Failed to generate session token");
            break;
          case TOKEN_ERROR.REFRESH_TOKEN_GEN_FAIL:
            app.log.error("Failed to generate refresh token");
            break;
        }
      }

      return reply.status(201).send({ user: newUser });
    },
  );
};
export default routes;
