import { describe, expect, it } from "vitest";
import { healthTerminationSchema } from "./health-termination";

const letter = {
  fullName: "Élodie Exemple",
  street: "Rue de Test 10",
  postalCode: "1200",
  city: "Genève",
  email: "",
  insurer: "Assureur de test",
  insurerStreet: "Case postale 10",
  insurerPostalCode: "1000",
  insurerCity: "Lausanne",
  policyNumber: "TEST-123",
  terminationDate: "2026-12-31",
  ordinaryModelConfirmed: false,
  place: "Genève",
  issuedOn: "2026-11-24",
  accepted: true,
  drawing: [
    [
      [0.1, 0.2],
      [0.4, 0.7],
      [0.8, 0.3],
    ],
  ],
};
describe("health termination document integrity", () => {
  it("preserves accented identity and rejects control characters or oversized fields", () => {
    expect(healthTerminationSchema.parse(letter).fullName).toBe(letter.fullName);
    expect(
      healthTerminationSchema.safeParse({ ...letter, fullName: "Name\nInjected paragraph" })
        .success,
    ).toBe(false);
    expect(healthTerminationSchema.safeParse({ ...letter, insurer: "a".repeat(101) }).success).toBe(
      false,
    );
  });
  it("allows only future ordinary deadlines, requiring June eligibility", () => {
    for (const terminationDate of ["2026-02-30", "2026-11-30", "2025-12-31", "2026-06-30"])
      expect(healthTerminationSchema.safeParse({ ...letter, terminationDate }).success).toBe(false);
    expect(
      healthTerminationSchema.safeParse({ ...letter, terminationDate: "2027-06-30" }).success,
    ).toBe(false);
    expect(
      healthTerminationSchema.safeParse({
        ...letter,
        terminationDate: "2027-06-30",
        ordinaryModelConfirmed: true,
      }).success,
    ).toBe(true);
  });
  it("requires a meaningful bounded signature and explicit confirmation", () => {
    for (const drawing of [
      [],
      [
        [
          [0.2, 0.2],
          [0.2, 0.2],
        ],
      ],
      [
        [
          [0, 0],
          [1.1, 0.5],
        ],
      ],
    ])
      expect(healthTerminationSchema.safeParse({ ...letter, drawing }).success).toBe(false);
    expect(healthTerminationSchema.safeParse({ ...letter, accepted: false }).success).toBe(false);
  });
});
