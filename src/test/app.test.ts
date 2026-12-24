import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import type { FastifyInstance } from "fastify";
import { buildApp } from "../app";

describe("bun-server-template", () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildApp({ logger: false });
  });

  afterAll(async () => {
    await app.close();
  });

  test("GET /api/v1/health returns alive: true", async () => {
    const res = await app.inject({
      method: "GET",
      url: "/api/v1/health",
    });

    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ alive: true });
  });

  test("GET /docs/json serves OpenAPI schema", async () => {
    const res = await app.inject({
      method: "GET",
      url: "/docs/json",
    });

    expect(res.statusCode).toBe(200);
    const spec = res.json();
    expect(spec.swagger ?? spec.openapi).toBeDefined();
    expect(spec.paths["/api/v1/health"]).toBeDefined();
    expect(spec.paths["/api/v1/auth/logout"]).toBeDefined();
  });

  test("GET /api/v1/auth/logout clears session and refresh cookies", async () => {
    const res = await app.inject({
      method: "GET",
      url: "/api/v1/auth/logout",
    });

    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ message: "logged out" });

    const setCookie = res.headers["set-cookie"];
    const cookies = Array.isArray(setCookie) ? setCookie : [setCookie ?? ""];
    expect(cookies.some((c) => c.startsWith("session_token=;"))).toBe(true);
    expect(cookies.some((c) => c.startsWith("refresh_token=;"))).toBe(true);
  });

  test("GET /api/v1/user/ returns 400 when no cookies are present", async () => {
    const res = await app.inject({
      method: "GET",
      url: "/api/v1/user/",
    });

    expect(res.statusCode).toBe(400);
  });

  test("POST /api/v1/auth/register/email-password validates request body", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/api/v1/auth/register/email-password",
      payload: { email: "not-an-email" },
    });

    expect(res.statusCode).toBe(400);
  });
});
