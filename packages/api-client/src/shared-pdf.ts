import { z } from "zod";
import {
  sharedPdfInfoSchema,
  sharedPdfListSchema,
  sharedPdfPublicSchema,
  sharedPdfOwnerSchema,
  sharedPdfUploadSchema,
  sharedPdfPublishSchema,
  sharedPdfSubmitSchema,
  sharedPdfAccessSchema,
  type SharedPdfSubmit,
  type SignatureZone,
} from "@coverview/contracts/shared-pdf";
export type {
  SharedPdfInfo,
  SharedPdfPublic,
  SignatureZone,
} from "@coverview/contracts/shared-pdf";
export { placeSignature } from "@coverview/contracts/shared-pdf";
export class SharedPdfApiError extends Error {
  constructor(
    readonly code: string,
    readonly status: number,
  ) {
    super(code);
  }
}
export function createSharedPdfClient(baseUrl: string) {
  const base = new URL(baseUrl);
  async function request(path: string, body?: unknown, csrf?: string, key?: string) {
    const response = await fetch(new URL(path, base), {
      method: body === undefined ? "GET" : "POST",
      credentials: "include",
      cache: "no-store",
      referrerPolicy: "no-referrer",
      signal: AbortSignal.timeout(path === "/wallet/shared-pdfs" && body ? 90000 : 20000),
      headers: {
        Accept: "application/json",
        ...(body === undefined
          ? {}
          : {
              "Content-Type": "application/json",
              "X-CSRF-Token": csrf ?? "",
              "Idempotency-Key": key ?? "",
            }),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    if (!response.ok) {
      const result = z
        .object({ error: z.object({ code: z.string() }) })
        .safeParse(await response.json().catch(() => null));
      throw new SharedPdfApiError(
        result.success ? result.data.error.code : "PDF_UNAVAILABLE",
        response.status,
      );
    }
    return response;
  }
  return {
    session: async () => sharedPdfOwnerSchema.parse(await (await request("/identity/me")).json()),
    loginUrl: new URL("/auth/login?surface=www", base).href,
    list: async (cursor?: string) =>
      sharedPdfListSchema.parse(
        await (
          await request(
            `/wallet/shared-pdfs${cursor ? `?cursor=${encodeURIComponent(cursor)}` : ""}`,
          )
        ).json(),
      ),
    item: async (id: string) =>
      sharedPdfInfoSchema.parse(
        await (await request(`/wallet/shared-pdfs/${z.uuid().parse(id)}`)).json(),
      ),
    upload: async (name: string, content: string, csrf: string, key: string) =>
      sharedPdfInfoSchema.parse(
        await (
          await request(
            "/wallet/shared-pdfs",
            sharedPdfUploadSchema.parse({ name, content }),
            csrf,
            key,
          )
        ).json(),
      ),
    publish: async (id: string, zone: SignatureZone, sourceHash: string, csrf: string) =>
      sharedPdfInfoSchema.parse(
        await (
          await request(
            `/wallet/shared-pdfs/${z.uuid().parse(id)}/publish`,
            sharedPdfPublishSchema.parse({ zone, sourceHash }),
            csrf,
            crypto.randomUUID(),
          )
        ).json(),
      ),
    moveZone: async (id: string, zone: SignatureZone, sourceHash: string, csrf: string) =>
      sharedPdfInfoSchema.parse(
        await (
          await request(
            `/wallet/shared-pdfs/${z.uuid().parse(id)}/zone`,
            sharedPdfPublishSchema.parse({ zone, sourceHash }),
            csrf,
            crypto.randomUUID(),
          )
        ).json(),
      ),
    revoke: async (id: string, csrf: string) =>
      sharedPdfInfoSchema.parse(
        await (
          await request(
            `/wallet/shared-pdfs/${z.uuid().parse(id)}/revoke`,
            {},
            csrf,
            crypto.randomUUID(),
          )
        ).json(),
      ),
    ownerPdf: async (id: string, version: "source" | "signed") =>
      (
        await request(`/wallet/shared-pdfs/${z.uuid().parse(id)}/pdf?version=${version}`)
      ).arrayBuffer(),
    status: async (token: string) =>
      sharedPdfPublicSchema.parse(
        await (
          await request("/public/shared-pdfs/status", sharedPdfAccessSchema.parse({ token }))
        ).json(),
      ),
    pdf: async (token: string) =>
      (
        await request("/public/shared-pdfs/pdf", sharedPdfAccessSchema.parse({ token }))
      ).arrayBuffer(),
    sign: async (input: SharedPdfSubmit, key: string) =>
      sharedPdfPublicSchema.parse(
        await (
          await request(
            "/public/shared-pdfs/sign",
            sharedPdfSubmitSchema.parse(input),
            undefined,
            key,
          )
        ).json(),
      ),
  };
}
