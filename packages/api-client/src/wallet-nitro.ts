import type { z } from "zod";
import {
  walletPreferences,
  walletAnalysis,
  walletAdminScope,
  walletAdminTerms,
  walletEditTerms,
  nitroScope,
  nitroPortfolio,
  nitroPolicyInput,
  nitroPolicyChange,
  nitroCreate,
  nitroList,
  nitroAdminList,
  nitroTarget,
  nitroAdminTarget,
  nitroAdminCommand,
  nitroReply,
  nitroAck,
  nitroQueue,
  nitroPending,
  nitroReceipt,
  nitroThread,
} from "@coverview/contracts";
type Read = { signal?: AbortSignal };
type Write = Read & { csrfToken: string; idempotencyKey: string };
type Request = <T>(
  path: string,
  schema: z.ZodType<T>,
  options?: Read,
  mutation?: { body: unknown; credentials: Write },
  authenticated?: boolean,
) => Promise<T>;
export function walletNitroMethods(request: Request) {
  function get<I extends z.ZodType, O>(path: string, schema: I, response: z.ZodType<O>) {
    return (value: z.input<I>, o?: Read) => {
      const params = new URLSearchParams();
      for (const [k, v] of Object.entries(schema.parse(value) as Record<string, unknown>))
        if (v !== undefined) params.set(k, String(v));
      return request(path + "?" + params.toString(), response, o, undefined, true);
    };
  }
  function post<I extends z.ZodType>(path: string, schema: I) {
    return (value: z.input<I>, o: Write) =>
      request(path, nitroReceipt, o, { body: schema.parse(value), credentials: o }, true);
  }
  return {
    walletAnalysis: get("/wallet/analysis", nitroScope, walletAnalysis),
    walletPreferences: get("/wallet/preferences", nitroScope, walletPreferences),
    walletSavePreferences: post("/wallet/preferences", walletPreferences),
    adminWalletTerms: get("/admin/wallet/terms", walletAdminScope, walletAdminTerms),
    adminWalletSaveTerms: post("/admin/wallet/terms", walletEditTerms),
    walletPortfolio: get("/wallet/portfolio", nitroScope, nitroPortfolio),
    walletEditPolicy: post("/wallet/manual-policies/update", nitroPolicyChange),
    walletAddPolicy: post("/wallet/manual-policies", nitroPolicyInput),
    walletThreads: get("/wallet/threads", nitroList, nitroQueue),
    walletThread: get("/wallet/threads/detail", nitroTarget, nitroThread),
    walletStart: post("/wallet/threads", nitroCreate),
    walletReply: post("/wallet/threads/reply", nitroReply),
    walletRead: post("/wallet/threads/read", nitroAck),
    adminWalletPending: (o?: Read) =>
      request("/admin/wallet/threads/pending", nitroPending, o, undefined, true),
    adminWalletThreads: get("/admin/wallet/threads", nitroAdminList, nitroQueue),
    adminWalletThread: get("/admin/wallet/threads/detail", nitroAdminTarget, nitroThread),
    adminWalletCommand: post("/admin/wallet/threads/action", nitroAdminCommand),
  };
}
