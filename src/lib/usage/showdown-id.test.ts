import { describe, expect, it } from "vitest";
import { showdownId } from "@/lib/usage/showdown-id";

describe("Showdown ID", () => {
  it("メガは元の姿、メスは末尾のf", () => {
    expect(showdownId("basculegion-male")).toBe("basculegion");
    expect(showdownId("basculegion-female")).toBe("basculegionf");
    expect(showdownId("garchomp-mega")).toBe("garchomp");
    expect(showdownId("charizard-mega-x")).toBe("charizard");
  });
});
