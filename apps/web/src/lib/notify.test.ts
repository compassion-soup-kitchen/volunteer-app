import { describe, expect, it } from "vitest";

import { chooseChannel } from "./notify";

describe("chooseChannel", () => {
  it("pushes to anyone with the phone app, and doesn't email them as well", () => {
    expect(chooseChannel({ deviceCount: 2, email: "aroha@example.com" })).toBe("push");
  });

  it("emails someone who only uses the website", () => {
    expect(chooseChannel({ deviceCount: 0, email: "hemi@example.com" })).toBe("email");
  });

  it("has no way to reach an offline volunteer without an address", () => {
    expect(chooseChannel({ deviceCount: 0, email: null })).toBeNull();
  });
});
