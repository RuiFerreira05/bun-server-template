import { usersTable } from "../db/schema";

declare module "fastify" {
  interface FastifyRequest {
    user: typeof usersTable.$inferSelect | null;
  }
  interface FastifyInstance {
    verifySession: (
      request: FastifyRequest,
      reply: FastifyReply,
    ) => Promise<void>;
  }
}
