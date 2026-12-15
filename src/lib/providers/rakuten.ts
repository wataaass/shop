import type { Offer } from "../types";
import { cleanText, toNumber } from "../text";

// 2026年5月以降の新エンドポイント（旧 app.rakuten.co.jp は廃止）
export const RAKUTEN_ENDPOINT =
  "https://openapi.rakuten.co.jp/ichibams/api/IchibaItem/Search/20220601";

export interface RakutenConfig {
  applicationId: string;
  accessKey: string;
  /** 楽天の管理画面で許可したサイトの URL。Referer ヘッダーとして送る */
  referer: string;
}

export function buildRakutenUrl(query: string, config: RakutenConfig, hits = 20): string {
  const params = new URLSearchParams({
    applicationId: config.applicationId,
    accessKey: config.accessKey,
    keyword: query,
    format: "json",
    formatVersion: "2",
    hits: String(hits),
    sort: "+itemPrice",
    availability: "1",
  });
  return `${RAKUTEN_ENDPOINT}?${params}`;
}

interface RakutenItem {
  itemCode?: string;
  itemName?: string;
  itemPrice?: number | string;
  itemUrl?: string;
  mediumImageUrls?: (string | { imageUrl?: string })[];
  shopName?: string;
  reviewAverage?: number | string;
  reviewCount?: number | string;
  itemCaption?: string;
  postageFlag?: number | string;
}

/** formatVersion=2 のレスポンスを共通の形に直す */
export function parseRakuten(json: unknown): Offer[] {
  const items = (json as { Items?: unknown[] })?.Items;
  if (!Array.isArray(items)) return [];
  return items.flatMap((raw, i): Offer[] => {
    // formatVersion=1 の { Item: {...} } 形式にも対応しておく
    const item = ((raw as { Item?: RakutenItem }).Item ?? raw) as RakutenItem;
    const price = toNumber(item.itemPrice);
    if (!item.itemName || price === null || !item.itemUrl) return [];
    const image = item.mediumImageUrls?.[0];
    const imageUrl = typeof image === "string" ? image : (image?.imageUrl ?? null);
    const review = toNumber(item.reviewAverage);
    return [
      {
        id: `rakuten:${item.itemCode ?? i}`,
        source: "rakuten",
        title: item.itemName,
        price,
        shipping: toNumber(item.postageFlag) === 0 ? "free" : "extra",
        url: item.itemUrl,
        imageUrl,
        shopName: item.shopName ?? "",
        reviewAverage: review && review > 0 ? review : null,
        reviewCount: toNumber(item.reviewCount) ?? 0,
        description: cleanText(item.itemCaption),
      },
    ];
  });
}
