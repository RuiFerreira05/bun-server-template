import type { FastifyPluginAsyncTypebox } from "@fastify/type-provider-typebox";
import { Type } from "typebox";

export const routes: FastifyPluginAsyncTypebox = async (app) => {
  app.get(
    "/health",
    {
      schema: {
        response: {
          200: Type.Object({
            alive: Type.Boolean(),
          }),
        },
      },
    },
    async (_, reply) => {
      reply.send({ alive: true });
    },
  );
};

export default routes;
