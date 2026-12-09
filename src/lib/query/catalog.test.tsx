import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useCatalog } from "@/lib/query/catalog";

function Probe() {
  const { data } = useCatalog();
  return <p>{data ? String(data.pokemon.length) : "待ち"}</p>;
}

function Pages() {
  const [page, setPage] = useState("calc");
  return (
    <div>
      <button type="button" onClick={() => setPage((current) => (current === "calc" ? "dex" : "calc"))}>切替</button>
      {page === "calc" ? <Probe /> : <p>図鑑画面</p>}
    </div>
  );
}

describe("図鑑キャッシュ", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("画面を離れても図鑑を取り直さない", async () => {
    let calls = 0;
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        calls += 1;
        return new Response(JSON.stringify({ pokemon: [{ nameJa: "カイリュー" }], moves: [], items: [], natures: [], abilities: [] }));
      }),
    );
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false, staleTime: 10 * 60 * 1000 } },
    });
    render(
      <QueryClientProvider client={client}>
        <Pages />
      </QueryClientProvider>,
    );
    await waitFor(() => expect(screen.getByText("1")).toBeDefined());
    fireEvent.click(screen.getByRole("button", { name: "切替" }));
    expect(screen.getByText("図鑑画面")).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "切替" }));
    expect(screen.getByText("1")).toBeDefined();
    expect(calls).toBe(1);
  });
});
