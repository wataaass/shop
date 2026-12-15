import { describe, expect, it } from "vitest";
import { buildRakutenUrl, parseRakuten } from "@/lib/providers/rakuten";
import { buildYahooUrl, parseYahoo } from "@/lib/providers/yahoo";

describe("楽天", () => {
  it("新エンドポイントに applicationId と accessKey を付ける", () => {
    const url = new URL(
      buildRakutenUrl("イヤホン", {
        applicationId: "app",
        accessKey: "pk_x",
        referer: "http://localhost/",
      }),
    );
    expect(url.host).toBe("openapi.rakuten.co.jp");
    expect(url.searchParams.get("applicationId")).toBe("app");
    expect(url.searchParams.get("accessKey")).toBe("pk_x");
    expect(url.searchParams.get("keyword")).toBe("イヤホン");
    expect(url.searchParams.get("formatVersion")).toBe("2");
  });

  it("formatVersion=2 の商品を共通の形に直す", () => {
    const offers = parseRakuten({
      Items: [
        {
          itemCode: "shop:1",
          itemName: "イヤホン A",
          itemPrice: 3980,
          itemUrl: "https://item.rakuten.co.jp/a",
          mediumImageUrls: ["https://img/a.jpg"],
          shopName: "Aストア",
          reviewAverage: 4.3,
          reviewCount: 12,
          itemCaption: "<b>重さ</b> 5g<br>連続再生 8時間",
          postageFlag: 0,
        },
      ],
    });
    expect(offers).toEqual([
      {
        id: "rakuten:shop:1",
        source: "rakuten",
        title: "イヤホン A",
        price: 3980,
        shipping: "free",
        url: "https://item.rakuten.co.jp/a",
        imageUrl: "https://img/a.jpg",
        shopName: "Aストア",
        reviewAverage: 4.3,
        reviewCount: 12,
        description: "重さ 5g\n連続再生 8時間",
      },
    ]);
  });

  it("formatVersion=1 の形や欠けた商品にも耐える", () => {
    const offers = parseRakuten({
      Items: [
        {
          Item: {
            itemName: "B",
            itemPrice: "1200",
            itemUrl: "u",
            postageFlag: 1,
            reviewAverage: 0,
          },
        },
        { itemName: "価格なし", itemUrl: "u" },
      ],
    });
    expect(offers).toHaveLength(1);
    expect(offers[0]).toMatchObject({ price: 1200, shipping: "extra", reviewAverage: null });
    expect(parseRakuten({ error: "wrong" })).toEqual([]);
  });
});

describe("Yahoo!ショッピング", () => {
  it("appid と検索語を付ける", () => {
    const url = new URL(buildYahooUrl("イヤホン", "yid"));
    expect(url.searchParams.get("appid")).toBe("yid");
    expect(url.searchParams.get("query")).toBe("イヤホン");
  });

  it("hits を共通の形に直し、送料の区分を読む", () => {
    const offers = parseYahoo({
      hits: [
        {
          code: "c1",
          name: "イヤホン C",
          price: 2980,
          url: "https://store.shopping.yahoo.co.jp/c",
          image: { medium: "https://img/c.jpg" },
          review: { rate: 4.5, count: 3 },
          seller: { name: "Cストア" },
          shipping: { code: 2 },
          description: "防水 IPX5",
        },
        { name: "条件付き", price: 100, url: "u", shipping: { code: 3 } },
        { name: "設定なし", price: 100, url: "u", shipping: { code: 1 } },
      ],
    });
    expect(offers[0]).toMatchObject({
      id: "yahoo:c1",
      source: "yahoo",
      imageUrl: "https://img/c.jpg",
      shipping: "free",
      shopName: "Cストア",
    });
    expect(offers.map((o) => o.shipping)).toEqual(["free", "extra", "unknown"]);
  });
});
