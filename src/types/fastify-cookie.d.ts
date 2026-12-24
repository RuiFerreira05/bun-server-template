import "@fastify/cookie";

export interface AppCookies {
  session_token?: string;
  refresh_token?: string;
}

declare module "fastify" {
  interface FastifyRequest {
    // Narrow down request.cookies to your application's defined cookies
    cookies: AppCookies;
  }

  interface FastifyReply {
    // Overload setCookie to restrict cookie names and values
    setCookie<K extends keyof AppCookies>(
      name: K,
      value: NonNullable<AppCookies[K]>,
      options?: import("@fastify/cookie").CookieSerializeOptions,
    ): this;

    clearCookie<K extends keyof AppCookies>(
      name: K,
      options?: import("@fastify/cookie").CookieSerializeOptions,
    ): this;
  }
}
