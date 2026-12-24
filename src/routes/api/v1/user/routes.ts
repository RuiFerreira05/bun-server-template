import type { FastifyPluginAsyncTypebox } from "@fastify/type-provider-typebox";
import { eq } from "drizzle-orm";
import { Type } from "typebox";
import { db } from "../../../../db/db";
import { sessionsTable } from "../../../../db/schema";
import { userDTO } from "../../../../models/models";
import {
  getRefreshCookie,
  getSessionCookie,
  refreshSession,
  TOKEN_ERROR,
} from "../../../../utils/tokens";

export const routes: FastifyPluginAsyncTypebox = async (app) => {
  app.get(
    "/",
    {
      schema: {
        response: {
          200: userDTO,
          400: Type.Object({
            message: Type.String(),
          }),
          401: Type.Object({
            message: Type.String(),
          }),
          404: Type.Object({
            message: Type.String(),
          }),
          500: Type.Object({
            message: Type.String(),
          }),
        },
      },
    },
    async (request, reply) => {
      const session_cookie = getSessionCookie(request);
      const refresh_cookie = getRefreshCookie(request);

      // 1. Happy path: try resolving the user from an active session first
      if (session_cookie?.valid && session_cookie.value) {
        const queryResult = await db.query.sessionsTable.findFirst({
          with: {
            user: true,
          },
          where: {
            token: session_cookie.value,
          },
        });

        if (queryResult?.user) {
          if (new Date() <= queryResult.expires_at) {
            return reply.send(queryResult.user);
          }

          await db
            .delete(sessionsTable)
            .where(eq(sessionsTable.token, queryResult.token));
        }
      }

      // 2. Fallback: session was missing, invalid, or expired in DB -> attempt refresh
      if (!refresh_cookie) {
        return reply
          .status(400)
          .send({ message: "No relevant cookies to parse in request" });
      }

      if (!refresh_cookie.value) {
        return reply.status(401).send({ message: "Refresh Token Invalid" });
      }

      const refreshResult = await refreshSession(refresh_cookie.value, reply);

      if (!refreshResult.ok) {
        switch (refreshResult.error) {
          case TOKEN_ERROR.SESSION_TOKEN_GEN_FAIL:
            return reply
              .status(500)
              .send({ message: "Session token generation failed" });
          case TOKEN_ERROR.REFRESH_TOKEN_EXPIRED:
            return reply.status(401).send({ message: "Refresh token expired" });
          default:
            return reply.status(401).send({ message: "Refresh token invalid" });
        }
      }

      return reply.send(refreshResult.value);
    },
  );
};

export default routes;
