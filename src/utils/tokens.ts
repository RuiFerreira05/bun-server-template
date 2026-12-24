import { unsign, type CookieSerializeOptions } from "@fastify/cookie";
import * as crypto from "crypto";
import { eq } from "drizzle-orm";
import type { FastifyReply, FastifyRequest } from "fastify";
import { db } from "../db/db";
import { rememberMeTable, sessionsTable } from "../db/schema";
import type { userDTOType } from "../models/models";
import { Err, Ok, type PromiseResult } from "../types/result";
import env from "./env";

export enum TOKEN_ERROR {
  NO_TOKENS_PRESENT,
  SESSION_TOKEN_GEN_FAIL,
  SESSION_TOKEN_INVALID,
  SESSION_TOKEN_EXPIRED,
  REFRESH_TOKEN_GEN_FAIL,
  REFRESH_TOKEN_INVALID,
  REFRESH_TOKEN_EXPIRED,
}

export const COOKIE_SETTINGS: CookieSerializeOptions = {
  httpOnly: true,
  secure: "auto",
  sameSite: "strict",
  signed: true,
  path: "/",
};

export const gen_token_string = () =>
  crypto.randomBytes(256).toBase64({ alphabet: "base64url" });

export const getRefreshCookie = (request: FastifyRequest) => {
  const cookie = request.cookies.refresh_token;
  if (!cookie) return undefined;
  return unsign(cookie, env.COOKIE_SECRET);
};
export const getSessionCookie = (request: FastifyRequest) => {
  const cookie = request.cookies.session_token;
  if (!cookie) return undefined;
  return unsign(cookie, env.COOKIE_SECRET);
};

export const setSessionCookie = (reply: FastifyReply, token: string) => {
  reply.setCookie("session_token", token, COOKIE_SETTINGS);
};

export const setRefreshCookie = (reply: FastifyReply, token: string) => {
  reply.setCookie("refresh_token", token, COOKIE_SETTINGS);
};

export async function genSessionToken(
  user_id: string,
): PromiseResult<string, TOKEN_ERROR.SESSION_TOKEN_GEN_FAIL> {
  const [response] = await db
    .insert(sessionsTable)
    .values({
      token: gen_token_string(),
      user_id: user_id,
      expires_at: new Date(
        Date.now() + 1000 * 60 * 60 * 24 * env.SESSION_TOKEN_EXPIRATION_DAYS,
      ),
    })
    .returning({
      token: sessionsTable.token,
    });

  if (!response) {
    return Err(TOKEN_ERROR.SESSION_TOKEN_GEN_FAIL);
  }

  return Ok(response.token);
}

export async function genRefreshToken(
  user_id: string,
): PromiseResult<string, TOKEN_ERROR.REFRESH_TOKEN_GEN_FAIL> {
  const [response] = await db
    .insert(rememberMeTable)
    .values({
      refreshToken: gen_token_string(),
      user_id: user_id,
      expires_at: new Date(
        Date.now() + 1000 * 60 * 60 * 24 * env.REFRESH_TOKEN_EXPIRATION_DAYS,
      ),
    })
    .returning({
      token: rememberMeTable.refreshToken,
    });

  if (!response) {
    return Err(TOKEN_ERROR.REFRESH_TOKEN_GEN_FAIL);
  }

  return Ok(response.token);
}

export async function setupCookies(
  reply: FastifyReply,
  user_id: string,
  remember_me: boolean,
): PromiseResult<
  null,
  TOKEN_ERROR.REFRESH_TOKEN_GEN_FAIL | TOKEN_ERROR.SESSION_TOKEN_GEN_FAIL
> {
  const result = await genSessionToken(user_id);

  if (!result.ok) {
    return Err(result.error);
  }

  setSessionCookie(reply, result.value);

  if (remember_me) {
    const result = await genRefreshToken(user_id);

    if (!result.ok) {
      return Err(result.error);
    } else {
      setRefreshCookie(reply, result.value);
    }
  }

  return Ok(null);
}

export async function refreshSession(
  refreshToken: string,
  reply: FastifyReply,
): PromiseResult<
  userDTOType,
  | TOKEN_ERROR.REFRESH_TOKEN_INVALID
  | TOKEN_ERROR.REFRESH_TOKEN_EXPIRED
  | TOKEN_ERROR.SESSION_TOKEN_GEN_FAIL
> {
  const refreshLookup = await db.query.rememberMeTable.findFirst({
    with: {
      user: true,
    },
    where: {
      refreshToken: refreshToken,
    },
  });

  if (!refreshLookup || !refreshLookup.user) {
    return Err(TOKEN_ERROR.REFRESH_TOKEN_INVALID);
  }

  if (new Date() > refreshLookup.expires_at) {
    await db
      .delete(rememberMeTable)
      .where(eq(rememberMeTable.refreshToken, refreshLookup.refreshToken));
    return Err(TOKEN_ERROR.REFRESH_TOKEN_EXPIRED);
  }

  const creationResult = await genSessionToken(refreshLookup.user_id);

  if (!creationResult.ok) {
    return Err(creationResult.error);
  }

  setSessionCookie(reply, creationResult.value);

  return Ok(refreshLookup.user);
}
