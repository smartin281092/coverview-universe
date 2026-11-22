import type { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import {
  supplementaryComparisonInputSchema,
  supplementaryComparisonSchema,
  type SupplementaryCatalog,
} from "@coverview/contracts/supplementary-insurance";
import { compareSupplementaryBenefits } from "./supplementary.comparison.js";

export function registerSupplementaryComparison(
  server: FastifyInstance,
  loadCatalog: () => Promise<SupplementaryCatalog>,
) {
  server.withTypeProvider<ZodTypeProvider>().post(
    "/supplementary-insurance/comparison",
    {
      bodyLimit: 2048,
      config: { rateLimit: { max: 60, timeWindow: "1 minute" } },
      schema: {
        body: supplementaryComparisonInputSchema,
        response: { 200: supplementaryComparisonSchema },
      },
    },
    async (request, reply) => {
      reply.header("cache-control", "no-store");
      return compareSupplementaryBenefits(await loadCatalog(), request.body);
    },
  );
}
