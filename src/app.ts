import type { TypeBoxTypeProvider } from "@fastify/type-provider-typebox";
import { eq } from "drizzle-orm";
import Fastify, { type FastifyReply, type FastifyRequest } from "fastify";
import { join } from "path";
import { db } from "./db/db";
import { sessionsTable } from "./db/schema";
import env from "./utils/env";
import { getSessionCookie } from "./utils/tokens";

function unauthorizedError(message: string) {
  return Object.assign(new Error(message), { statusCode: 401 });
}

export async function buildApp(options?: { logger?: boolean }) {
  const app = Fastify({
    logger: options?.logger ?? true,
  }).withTypeProvider<TypeBoxTypeProvider>();

  // swagger
  await app.register(import("@fastify/swagger"));

  await app.register(import("@fastify/swagger-ui"), {
    routePrefix: "/docs",
  });

  // cookies
  await app.register(import("@fastify/cookie"), {
    secret: env.COOKIE_SECRET,
    hook: "onRequest",
    parseOptions: {
      httpOnly: true,
      sameSite: "strict",
      secure: "auto",
    },
  });

  // auth
  await app.register(import("@fastify/auth"));

  app.decorateRequest("user", null);

  app.decorate(
    "verifySession",
    async (request: FastifyRequest, _reply: FastifyReply) => {
      let sessionToken: string | undefined;

      const authHeader = request.headers.authorization;
      if (authHeader?.startsWith("Bearer ")) {
        sessionToken = authHeader.slice("Bearer ".length).trim();
      } else {
        const sessionCookie = getSessionCookie(request);
        if (sessionCookie?.valid && sessionCookie.value) {
          sessionToken = sessionCookie.value;
        }
      }

      if (!sessionToken) {
        throw unauthorizedError("Missing or invalid session token");
      }

      const response = await db.query.sessionsTable.findFirst({
        with: {
          user: true,
        },
        where: {
          token: sessionToken,
        },
      });

      if (!response || !response.user) {
        throw unauthorizedError("No session with this ID");
      }

      if (new Date() > response.expires_at) {
        await db
          .delete(sessionsTable)
          .where(eq(sessionsTable.token, response.token));
        throw unauthorizedError("Session expired");
      }

      request.user = response.user;
    },
  );

  // autoload
  await app.register(import("@fastify/autoload"), {
    dir: join(__dirname, "routes"),
  });

  return app;
}
