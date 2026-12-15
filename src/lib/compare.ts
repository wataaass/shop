import type { Offer } from "./types";

export interface SpecRow {
  name: string;
  /** 商品ごとの値。並びは比較に渡した商品の順 */
  values: string[];
}

export interface CompareResult {
  specs: SpecRow[];
  summary: string;
}

export const MAX_COMPARE = 4;

/** WebLLM の response_format に渡す JSON Schema（出力をこの形に縛る） */
export const COMPARE_SCHEMA = {
  type: "object",
  properties: {
    specs: {
      type: "array",
      items: {
        type: "object",
        properties: {
          name: { type: "string" },
          values: { type: "array", items: { type: "string" } },
        },
        required: ["name", "values"],
      },
    },
    summary: { type: "string" },
  },
  required: ["specs", "summary"],
} as const;

export function buildComparePrompt(offers: Offer[]): { system: string; user: string } {
  const system = [
    "あなたは買い物の比較アシスタントです。",
    "渡された商品の説明だけを根拠に、仕様（容量・サイズ・重さ・性能・素材・付属品など、その商品で重要な項目）を抜き出して比べます。",
    "説明に書かれていない値は推測せず「不明」とします。",
    '出力は JSON だけにします: {"specs":[{"name":"項目名","values":["商品1の値","商品2の値"]}],"summary":"違いと、どんな人にどれが向くかを日本語で3文以内"}',
    "values の数は商品の数と同じにし、商品の順番を守ります。項目は多くても8個にします。",
  ].join("\n");
  const user = offers
    .map(
      (o, i) =>
        `【商品${i + 1}】${o.title}\n価格: ${o.price.toLocaleString("ja-JP")}円\n説明: ${o.description || "（説明なし）"}`,
    )
    .join("\n\n");
  return { system, user };
}

/** 小さいモデルの出力は崩れやすいので、JSON 部分を拾って形をそろえる */
export function parseCompareResult(raw: string, productCount: number): CompareResult {
  const text = raw
    .replace(/<think>[\s\S]*?<\/think>/g, "")
    .replace(/```(?:json)?/g, "")
    .trim();
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end <= start) throw new Error("AI の出力から比較表を読み取れませんでした");

  let data: unknown;
  try {
    data = JSON.parse(text.slice(start, end + 1));
  } catch {
    throw new Error("AI の出力から比較表を読み取れませんでした");
  }

  const obj = data as { specs?: unknown; summary?: unknown };
  const specs: SpecRow[] = (Array.isArray(obj.specs) ? obj.specs : []).flatMap((row) => {
    const r = row as { name?: unknown; values?: unknown };
    if (typeof r.name !== "string" || !r.name.trim()) return [];
    const values = Array.isArray(r.values) ? r.values.map((v) => String(v ?? "").trim()) : [];
    const fixed = Array.from({ length: productCount }, (_, i) => values[i] || "不明");
    return [{ name: r.name.trim(), values: fixed }];
  });
  return { specs, summary: typeof obj.summary === "string" ? obj.summary.trim() : "" };
}
