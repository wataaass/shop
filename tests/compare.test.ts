import { describe, expect, it } from "vitest";
import { buildComparePrompt, parseCompareResult } from "@/lib/compare";
import { mockOffers } from "@/lib/providers/mock";

describe("parseCompareResult", () => {
  it("思考タグやコードブロックに包まれた JSON を読む", () => {
    const raw =
      '<think>考え中</think>```json\n{"specs":[{"name":"容量","values":["64GB","256GB"]}],"summary":"大容量なら2つ目"}\n```';
    expect(parseCompareResult(raw, 2)).toEqual({
      specs: [{ name: "容量", values: ["64GB", "256GB"] }],
      summary: "大容量なら2つ目",
    });
  });

  it("値の数を商品数にそろえ、空は「不明」にする", () => {
    const raw =
      '{"specs":[{"name":"重さ","values":["150g",""]},{"name":"","values":[]}],"summary":1}';
    expect(parseCompareResult(raw, 3)).toEqual({
      specs: [{ name: "重さ", values: ["150g", "不明", "不明"] }],
      summary: "",
    });
  });

  it("JSON がなければエラーにする", () => {
    expect(() => parseCompareResult("比べられません", 2)).toThrow("読み取れません");
  });
});

describe("buildComparePrompt", () => {
  it("商品ごとに番号・価格・説明を入れる", () => {
    const { user } = buildComparePrompt(mockOffers("イヤホン").slice(0, 2));
    expect(user).toContain("【商品1】");
    expect(user).toContain("【商品2】");
    expect(user).toContain("12,800円");
  });
});
