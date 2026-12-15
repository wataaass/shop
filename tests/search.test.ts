import { describe, expect, it, vi } from "vitest";
import { configFromEnv, searchAll } from "@/lib/search";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

describe("searchAll", () => {
  it("API キーがなければサンプルを返す", async () => {
    const fetcher = vi.fn();
    const res = await searchAll("テスト", {}, fetcher);
    expect(res.usingMock).toBe(true);
    expect(res.offers.length).toBeGreaterThan(0);
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("2つのサイトを合わせて安い順に並べ、楽天には Referer を送る", async () => {
    const fetcher = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>(async (url) =>
      url.includes("rakuten")
        ? json({ Items: [{ itemName: "R", itemPrice: 500, itemUrl: "r", postageFlag: 1 }] })
        : json({
            hits: [
              { name: "Y", price: 300, url: "y" },
              { name: "Y2", price: 500, url: "y2", shipping: { code: 2 } },
            ],
          }),
    );
    const res = await searchAll(
      "x",
      {
        rakuten: { applicationId: "a", accessKey: "k", referer: "https://example.com/" },
        yahooAppId: "y",
      },
      fetcher,
    );
    expect(res.offers.map((o) => o.title)).toEqual(["Y", "Y2", "R"]);
    const rakutenCall = fetcher.mock.calls.find(([u]) => u.includes("rakuten"));
    expect(new Headers(rakutenCall?.[1]?.headers).get("Referer")).toBe("https://example.com/");
  });

  it("片方が失敗しても、もう片方の結果は出す", async () => {
    const fetcher = vi.fn(async (url: string) =>
      url.includes("rakuten")
        ? json({ error: "forbidden" }, 403)
        : json({ hits: [{ name: "Y", price: 1, url: "y" }] }),
    );
    const res = await searchAll(
      "x",
      {
        rakuten: { applicationId: "a", accessKey: "k", referer: "http://localhost/" },
        yahooAppId: "y",
      },
      fetcher,
    );
    expect(res.offers).toHaveLength(1);
    expect(res.sources.find((s) => s.source === "rakuten")).toMatchObject({ ok: false });
    expect(res.sources.find((s) => s.source === "rakuten")?.message).toContain("403");
  });
});

describe("configFromEnv", () => {
  it("楽天は ID とアクセスキーの両方があるときだけ使う", () => {
    expect(configFromEnv({ RAKUTEN_APPLICATION_ID: "a" }).rakuten).toBeUndefined();
    expect(
      configFromEnv({ RAKUTEN_APPLICATION_ID: "a", RAKUTEN_ACCESS_KEY: "k" }).rakuten?.referer,
    ).toBe("http://localhost:3000/");
  });
});
