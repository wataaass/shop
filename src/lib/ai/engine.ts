"use client";

import type { MLCEngineInterface } from "@mlc-ai/web-llm";
import type { Offer } from "../types";
import {
  buildComparePrompt,
  COMPARE_SCHEMA,
  parseCompareResult,
  type CompareResult,
} from "../compare";

/** 日本語に強く、スマホでも動く大きさ（約2.2GB） */
export const MODEL_ID = "Qwen3.5-2B-q4f16_1-MLC";

let enginePromise: Promise<MLCEngineInterface> | null = null;

/** WebGPU の API があっても GPU を使えないことがあるので、アダプターを実際に取って確かめる */
export async function isWebGPUAvailable(): Promise<boolean> {
  if (typeof navigator === "undefined" || !("gpu" in navigator)) return false;
  try {
    const gpu = (navigator as Navigator & { gpu: { requestAdapter(): Promise<unknown> } }).gpu;
    return (await gpu.requestAdapter()) !== null;
  } catch {
    return false;
  }
}

/** 初回はモデルをダウンロードする。2回目以降はブラウザのキャッシュから読む */
export function loadEngine(onProgress: (text: string, progress: number) => void) {
  if (!enginePromise) {
    enginePromise = import("@mlc-ai/web-llm")
      .then(({ CreateMLCEngine }) =>
        CreateMLCEngine(MODEL_ID, {
          initProgressCallback: (r) => onProgress(r.text, r.progress),
        }),
      )
      .catch((e) => {
        enginePromise = null;
        throw e;
      });
  }
  return enginePromise;
}

export async function compareOffers(
  offers: Offer[],
  onProgress: (text: string, progress: number) => void,
): Promise<CompareResult> {
  const engine = await loadEngine(onProgress);
  const { system, user } = buildComparePrompt(offers);
  const reply = await engine.chat.completions.create({
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
    temperature: 0.2,
    max_tokens: 1200,
    response_format: { type: "json_object", schema: JSON.stringify(COMPARE_SCHEMA) },
    extra_body: { enable_thinking: false },
  });
  return parseCompareResult(reply.choices[0]?.message.content ?? "", offers.length);
}

/** モデルがすでにブラウザに保存されているか（初回ダウンロードの案内に使う） */
export async function isModelCached(): Promise<boolean> {
  try {
    const { hasModelInCache } = await import("@mlc-ai/web-llm");
    return await hasModelInCache(MODEL_ID);
  } catch {
    return false;
  }
}
