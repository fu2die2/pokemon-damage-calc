import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { TypeIcon } from "@/components/ui/TypeIcon";

describe("タイプアイコン", () => {
  it("タイプ名を画像の代替テキストにする", () => {
    render(<TypeIcon type="みず" />);
    expect(screen.getByRole("img", { name: "みず" })).toBeDefined();
  });

  it("タイプが空なら何も出さない", () => {
    render(<TypeIcon />);
    expect(screen.queryByRole("img")).toBeNull();
  });
});
