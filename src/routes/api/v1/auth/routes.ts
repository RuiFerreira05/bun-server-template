import {
  Type,
  type FastifyPluginAsyncTypebox,
} from "@fastify/type-provider-typebox";
import { eq } from "drizzle-orm";
import { db } from "../../../../db/db";
import { rememberMeTable, sessionsTable } from "../../../../db/schema";
import {
  COOKIE_SETTINGS,
  getRefreshCookie,
  getSessionCookie,
} from "../../../../utils/tokens";

export const routes: FastifyPluginAsyncTypebox = async (app) => {
  app.get(
    "/logout",
    {
      schema: {
        response: {
          200: Type.Object({
            message: Type.String(),
          }),
        },
      },
    },
    async (request, reply) => {
      const sessionCookie = getSessionCookie(request);
      if (sessionCookie?.valid && sessionCookie.value) {
        await db
          .delete(sessionsTable)
          .where(eq(sessionsTable.token, sessionCookie.value));
      }

      const refreshCookie = getRefreshCookie(request);
      if (refreshCookie?.valid && refreshCookie.value) {
        await db
          .delete(rememberMeTable)
          .where(eq(rememberMeTable.refreshToken, refreshCookie.value));
      }

      reply.clearCookie("session_token", { path: COOKIE_SETTINGS.path });
      reply.clearCookie("refresh_token", { path: COOKIE_SETTINGS.path });

      return reply.send({ message: "logged out" });
    },
  );
};

export default routes;
