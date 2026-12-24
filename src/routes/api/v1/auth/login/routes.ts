import type { FastifyPluginAsyncTypebox } from "@fastify/type-provider-typebox";
import * as argon2 from "argon2";
import { Type } from "typebox";
import { db } from "../../../../../db/db";
import { userDTO } from "../../../../../models/models";
import { TOKEN_ERROR, setupCookies } from "../../../../../utils/tokens";

export const routes: FastifyPluginAsyncTypebox = async (app) => {
  app.post(
    "/email-password",
    {
      schema: {
        response: {
          200: Type.Object({
            user: userDTO,
          }),
          401: Type.Object({
            error: Type.String(),
          }),
          500: Type.Object({
            error: Type.String(),
          }),
        },
        body: Type.Object({
          email: Type.String({ format: "email" }),
          password: Type.String(),
          rememberMe: Type.Boolean(),
        }),
      },
    },
    async (request, reply) => {
      const user = await db.query.usersTable.findFirst({
        where: {
          email: request.body.email,
        },
      });

      if (!user) {
        reply.status(401).send({ error: "Invalid email or password" });
        return;
      }

      const password = await db.query.passwordsTable.findFirst({
        where: {
          user_id: user.id,
        },
      });

      if (!password) {
        reply.status(401).send({ error: "Invalid email or password" });
        return;
      }

      if (
        !(await argon2.verify(password.password_hash, request.body.password))
      ) {
        reply.status(401).send({ error: "Invalid email or password" });
        return;
      }

      const result = await setupCookies(
        reply,
        user.id,
        request.body.rememberMe,
      );

      if (!result.ok) {
        switch (result.error) {
          case TOKEN_ERROR.SESSION_TOKEN_GEN_FAIL:
            return reply
              .status(500)
              .send({ error: "Could not generate session token" });
          case TOKEN_ERROR.REFRESH_TOKEN_GEN_FAIL:
            app.log.error("Could not generate refresh token");
            break;
        }
      }

      return reply.send({ user });
    },
  );
};

export default routes;
