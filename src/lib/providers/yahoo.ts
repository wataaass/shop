import type { Offer, Shipping } from "../types";
import { cleanText, toNumber } from "../text";

export const YAHOO_ENDPOINT = "https://shopping.yahooapis.jp/ShoppingWebService/V3/itemSearch";

export function buildYahooUrl(query: string, appId: string, results = 20): string {
  const params = new URLSearchParams({
    appid: appId,
    query,
    results: String(results),
    sort: "+price",
    in_stock: "true",
  });
  return `${YAHOO_ENDPOINT}?${params}`;
}

interface YahooHit {
  code?: string;
  name?: string;
  description?: string;
  url?: string;
  price?: number | string;
  image?: { small?: string; medium?: string };
  review?: { rate?: number | string; count?: number | string };
  seller?: { name?: string };
  shipping?: { code?: number | string };
}

// shipping.code: 1=設定なし, 2=送料無料, 3=条件付き送料無料
function toShipping(code: unknown): Shipping {
  const n = toNumber(code);
  if (n === 2) return "free";
  if (n === 3) return "extra";
  return "unknown";
}

export function parseYahoo(json: unknown): Offer[] {
  const hits = (json as { hits?: unknown[] })?.hits;
  if (!Array.isArray(hits)) return [];
  return hits.flatMap((raw, i): Offer[] => {
    const hit = raw as YahooHit;
    const price = toNumber(hit.price);
    if (!hit.name || price === null || !hit.url) return [];
    const review = toNumber(hit.review?.rate);
    return [
      {
        id: `yahoo:${hit.code ?? i}`,
        source: "yahoo",
        title: hit.name,
        price,
        shipping: toShipping(hit.shipping?.code),
        url: hit.url,
        imageUrl: hit.image?.medium ?? hit.image?.small ?? null,
        shopName: hit.seller?.name ?? "",
        reviewAverage: review && review > 0 ? review : null,
        reviewCount: toNumber(hit.review?.count) ?? 0,
        description: cleanText(hit.description),
      },
    ];
  });
}
