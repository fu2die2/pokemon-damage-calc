import { fireEvent, render, screen } from "@testing-library/react";
import { useRef, useState } from "react";
import { describe, expect, it } from "vitest";
import { SessionProvider, useCalcSession } from "@/lib/session/context";

function CalcProbe() {
  const renders = useRef(0);
  renders.current += 1;
  const { attacker, move, setCalc } = useCalcSession();
  return (
    <div>
      <p>{`${attacker || "なし"}/${move || "なし"}`}</p>
      <p>{`描画 ${renders.current}`}</p>
      <button type="button" onClick={() => setCalc("attacker", "カイリュー")}>攻撃側</button>
      <button type="button" onClick={() => setCalc("attacker", "カイリュー")}>同じ攻撃側</button>
      <button type="button" onClick={() => setCalc("move", (prev) => `${prev}げきりん`)}>技</button>
    </div>
  );
}

function Pages() {
  const [page, setPage] = useState<"calc" | "dex">("calc");
  return (
    <SessionProvider>
      <button type="button" onClick={() => setPage("dex")}>図鑑へ</button>
      <button type="button" onClick={() => setPage("calc")}>計算へ</button>
      {page === "calc" ? <CalcProbe /> : <p>図鑑</p>}
    </SessionProvider>
  );
}

describe("画面をまたぐ Context", () => {
  it("更新しても他の項目は残り、同じ値では描画しない", () => {
    render(
      <SessionProvider>
        <CalcProbe />
      </SessionProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "技" }));
    fireEvent.click(screen.getByRole("button", { name: "攻撃側" }));
    expect(screen.getByText("カイリュー/げきりん")).toBeDefined();
    const rendered = screen.getByText(/描画 /).textContent;
    fireEvent.click(screen.getByRole("button", { name: "同じ攻撃側" }));
    expect(screen.getByText(/描画 /).textContent).toBe(rendered);
  });

  it("画面を離れても入力が残る", () => {
    render(<Pages />);
    fireEvent.click(screen.getByRole("button", { name: "攻撃側" }));
    fireEvent.click(screen.getByRole("button", { name: "図鑑へ" }));
    expect(screen.getByText("図鑑")).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "計算へ" }));
    expect(screen.getByText("カイリュー/なし")).toBeDefined();
  });
});
