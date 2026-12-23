/**
 * Dashboard screens clear a field by setting it to undefined; JSON would drop
 * it, so the payload must carry null (top level) or "" (contact) instead.
 */
import { describe, expect, it } from "vitest";
import { listingPatchPayload } from "@/lib/remote-vendor-store";

describe("listingPatchPayload", () => {
  it("sends emptied top-level fields as null", () => {
    const body = JSON.parse(
      JSON.stringify(listingPatchPayload({ team: undefined, startingPriceINR: undefined, founder: undefined })),
    );
    expect(body).toEqual({ team: null, startingPriceINR: null, founder: null });
  });

  it("sends emptied contact fields as empty strings and keeps the rest", () => {
    const body = JSON.parse(
      JSON.stringify(
        listingPatchPayload({ contact: { whatsapp: "9876543210", email: undefined, website: undefined } }),
      ),
    );
    expect(body).toEqual({ contact: { whatsapp: "9876543210", email: "", website: "" } });
  });

  it("leaves fields that were not touched out of the payload", () => {
    expect(listingPatchPayload({ tagline: "Hello" })).toEqual({ tagline: "Hello" });
  });
});
