import { z } from "zod";
import {
  lsa45BrowserSchema,
  lsa45IdSchema,
  lsa45ListSchema,
  lsa45StatusSchema,
  lsa45SubmitSchema,
  type Lsa45Submit,
} from "@coverview/contracts/public-lsa45";
export class Lsa45ApiError extends Error {
  constructor(
    readonly code: string,
    readonly status: number,
  ) {
    super(code);
  }
}
export function createLsa45Client(baseUrl: string) {
  const base = new URL(baseUrl);
  if (!["http:", "https:"].includes(base.protocol) || base.username || base.password)
    throw new Error("Invalid API URL");
  async function request<T>(
    path: string,
    schema: z.ZodType<T>,
    options?: { body?: unknown; csrf?: string; key?: string; signal?: AbortSignal | undefined },
  ) {
    const timeout = AbortSignal.timeout(20000);
    const response = await fetch(new URL(path, base), {
      method: options?.body === undefined ? "GET" : "POST",
      credentials: "include",
      cache: "no-store",
      signal: options?.signal ? AbortSignal.any([timeout, options.signal]) : timeout,
      headers: {
        Accept: "application/json",
        ...(options?.body === undefined
          ? {}
          : {
              "Content-Type": "application/json",
              "X-CSRF-Token": options.csrf ?? "",
              "Idempotency-Key": options.key ?? "",
            }),
      },
      ...(options?.body === undefined ? {} : { body: JSON.stringify(options.body) }),
    });
    const json: unknown = await response.json();
    if (!response.ok) {
      const parsed = z.object({ error: z.object({ code: z.string() }) }).safeParse(json);
      throw new Lsa45ApiError(
        parsed.success ? parsed.data.error.code : "LSA45_UNAVAILABLE",
        response.status,
      );
    }
    return schema.parse(json);
  }
  return {
    recover: (key: string, signal?: AbortSignal) =>
      request(`/public/lsa45/commands/${z.uuid().parse(key)}`, lsa45StatusSchema, { signal }),
    browser: (signal?: AbortSignal) =>
      request("/public/lsa45/browser", lsa45BrowserSchema, { signal }),
    submit: (input: Lsa45Submit, csrf: string, key: string) =>
      request("/public/lsa45", lsa45StatusSchema, {
        body: lsa45SubmitSchema.parse(input),
        csrf,
        key,
      }),
    status: (id: string, signal?: AbortSignal) =>
      request(`/public/lsa45/${lsa45IdSchema.parse(id)}`, lsa45StatusSchema, { signal }),
    list: (surface: "admin" | "wallet", cursor?: string, signal?: AbortSignal) =>
      request(
        `/${surface}/lsa45${cursor ? `?cursor=${encodeURIComponent(cursor)}` : ""}`,
        lsa45ListSchema,
        { signal },
      ),
    pdfUrl: (surface: "admin" | "wallet", id: string) =>
      new URL(`/${surface}/lsa45/${lsa45IdSchema.parse(id)}/pdf`, base).href,
  };
}

export {
  lsa45IdentitySchema,
  lsa45SubmitSchema,
  lsa45Template,
} from "@coverview/contracts/public-lsa45";
export type { Lsa45Submit, Lsa45Status } from "@coverview/contracts/public-lsa45";
