export type Source = "rakuten" | "yahoo" | "mock";

export const SOURCE_LABEL: Record<Source, string> = {
  rakuten: "楽天市場",
  yahoo: "Yahoo!ショッピング",
  mock: "サンプル",
};

/** 送料: free=送料無料, extra=別途, unknown=不明 */
export type Shipping = "free" | "extra" | "unknown";

export interface Offer {
  id: string;
  source: Source;
  title: string;
  price: number;
  shipping: Shipping;
  url: string;
  imageUrl: string | null;
  shopName: string;
  reviewAverage: number | null;
  reviewCount: number;
  description: string;
}

export interface SourceStatus {
  source: Source;
  ok: boolean;
  count: number;
  message?: string;
}

export interface SearchResponse {
  query: string;
  offers: Offer[];
  sources: SourceStatus[];
  /** API キーが1つもなく、サンプルデータを返したとき true */
  usingMock: boolean;
}
