import { terminationContactsSchema } from "@coverview/contracts/termination-contacts";
export type { TerminationContact } from "@coverview/contracts/termination-contacts";
export async function loadTerminationContacts(baseUrl: string, signal?: AbortSignal) {
  const timeout = AbortSignal.timeout(12000);
  const response = await fetch(new URL("/health-insurance/termination-contacts", baseUrl), {
    signal: signal ? AbortSignal.any([timeout, signal]) : timeout,
  });
  if (!response.ok) throw new Error("TERMINATION_DIRECTORY_UNAVAILABLE");
  return terminationContactsSchema.parse(await response.json());
}
