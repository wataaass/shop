import type { Offer } from "../types";

/** API キーがないときに画面と比較の流れを試すためのサンプル。実在の商品ではない */
export function mockOffers(query: string): Offer[] {
  const variants = [
    {
      suffix: "スタンダード",
      price: 12800,
      spec: "容量 64GB／重さ 180g／バッテリー 10時間／防水 IPX4",
    },
    { suffix: "プロ", price: 24800, spec: "容量 256GB／重さ 210g／バッテリー 18時間／防水 IPX7" },
    { suffix: "ライト", price: 8980, spec: "容量 32GB／重さ 150g／バッテリー 8時間／防水なし" },
    {
      suffix: "プロ（型落ち）",
      price: 19800,
      spec: "容量 128GB／重さ 215g／バッテリー 15時間／防水 IPX7",
    },
  ];
  return variants.map((v, i) => ({
    id: `mock:${i}`,
    source: "mock",
    title: `【サンプル】${query} ${v.suffix}`,
    price: v.price,
    shipping: i % 2 === 0 ? "free" : "extra",
    url: "#",
    imageUrl: null,
    shopName: "サンプルストア",
    reviewAverage: [4.2, 4.6, 3.8, 4.4][i],
    reviewCount: [120, 58, 340, 21][i],
    description: `${query}の${v.suffix}モデル。${v.spec}。※画面確認用のサンプルデータです。`,
  }));
}
