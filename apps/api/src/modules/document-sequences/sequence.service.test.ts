import { describe, expect, it } from "vitest";
import { nextDocumentNumber } from "./sequence.service.js";

describe("nextDocumentNumber", () => {
  it("formats document numbers from the tenant sequence", async () => {
    const db = {
      documentSequence: {
        upsert: async () => ({
          prefix: "DEV",
          pattern: "DEV-{YYYY}-{SEQ4}",
          currentValue: 12n
        })
      }
    };

    await expect(
      nextDocumentNumber(db as never, "tenant-id", "quotation", new Date("2026-07-10T00:00:00.000Z"))
    ).resolves.toBe("DEV-2026-0012");
  });
});
