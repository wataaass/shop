"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { ComparePanel, type CompareState } from "@/components/ComparePanel";
import { OfferRow } from "@/components/OfferRow";
import { compareOffers, isModelCached, isWebGPUAvailable } from "@/lib/ai/engine";
import { MAX_COMPARE } from "@/lib/compare";
import { SOURCE_LABEL, type SearchResponse } from "@/lib/types";
import styles from "./page.module.css";

type SearchState =
  | { phase: "idle" }
  | { phase: "loading" }
  | { phase: "done"; data: SearchResponse }
  | { phase: "error"; message: string };

export default function Home() {
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState<SearchState>({ phase: "idle" });
  const [selected, setSelected] = useState<string[]>([]);
  const [compare, setCompare] = useState<CompareState>({ phase: "idle" });
  const [gpu, setGpu] = useState<boolean | null>(null);
  const [cached, setCached] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // navigator はブラウザでしか読めないので、表示後に調べる
    isWebGPUAvailable().then(setGpu);
    isModelCached().then(setCached);
  }, []);

  async function onSearch(e: FormEvent) {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    setSearch({ phase: "loading" });
    setSelected([]);
    setCompare({ phase: "idle" });
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? `検索に失敗しました（${res.status}）`);
      setSearch({ phase: "done", data });
    } catch (err) {
      setSearch({
        phase: "error",
        message: err instanceof Error ? err.message : "検索に失敗しました",
      });
    }
  }

  function toggle(id: string) {
    setSelected((cur) =>
      cur.includes(id)
        ? cur.filter((x) => x !== id)
        : cur.length < MAX_COMPARE
          ? [...cur, id]
          : cur,
    );
  }

  async function onCompare() {
    if (search.phase !== "done") return;
    const offers = selected
      .map((id) => search.data.offers.find((o) => o.id === id))
      .filter((o) => o !== undefined);
    setCompare({ phase: "loading", text: "AI を準備しています", progress: 0 });
    requestAnimationFrame(() => panelRef.current?.scrollIntoView({ behavior: "smooth" }));
    try {
      const result = await compareOffers(offers, (text, progress) =>
        setCompare({ phase: "loading", text, progress }),
      );
      setCached(true);
      setCompare({ phase: "done", offers, result });
    } catch (err) {
      setCompare({
        phase: "error",
        message: `比較できませんでした: ${err instanceof Error ? err.message : String(err)}`,
      });
    }
  }

  const offers = search.phase === "done" ? search.data.offers : [];
  const minPrice = offers.length ? Math.min(...offers.map((o) => o.price)) : null;
  const comparing = compare.phase === "loading";

  return (
    <main className={styles.main}>
      <header className={styles.header}>
        <h1 className={styles.logo}>ねふだ</h1>
        <p className={styles.lead}>いくつものお店の値段を並べて、仕様の違いまで比べます。</p>
      </header>

      <form className={styles.search} onSubmit={onSearch} role="search">
        <label htmlFor="q" className="visually-hidden">
          商品名
        </label>
        <input
          id="q"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="商品名や型番（例: ワイヤレスイヤホン）"
          maxLength={100}
          autoComplete="off"
          enterKeyHint="search"
        />
        <button type="submit" disabled={search.phase === "loading" || !query.trim()}>
          {search.phase === "loading" ? "検索中" : "検索"}
        </button>
      </form>

      {search.phase === "error" && <p className={styles.error}>{search.message}</p>}

      {search.phase === "done" && (
        <section aria-labelledby="results-heading" className={styles.results}>
          <div className={styles.resultsHead}>
            <h2 id="results-heading">「{search.data.query}」の価格（安い順）</h2>
            <ul className={styles.sources}>
              {search.data.sources.map((s) => (
                <li key={s.source} className={s.ok ? undefined : styles.sourceError}>
                  {SOURCE_LABEL[s.source]}{" "}
                  {s.ok ? `${s.count}件` : `取得できませんでした（${s.message}）`}
                </li>
              ))}
            </ul>
          </div>

          {search.data.usingMock && (
            <p className={styles.notice}>
              API キーが設定されていないため、サンプルデータを表示しています。設定方法は README
              を見てください。
            </p>
          )}

          {offers.length === 0 ? (
            <p className={styles.empty}>
              見つかりませんでした。言葉を短くするか、型番で探してみてください。
            </p>
          ) : (
            <>
              <p className={styles.hint}>
                比べたい商品にチェックを入れてください（{MAX_COMPARE}件まで）。
              </p>
              <ul className={styles.list}>
                {offers.map((o) => (
                  <OfferRow
                    key={o.id}
                    offer={o}
                    cheapest={o.price === minPrice}
                    selected={selected.includes(o.id)}
                    selectDisabled={selected.length >= MAX_COMPARE || comparing}
                    onToggle={() => toggle(o.id)}
                  />
                ))}
              </ul>
            </>
          )}
        </section>
      )}

      <div ref={panelRef}>
        <ComparePanel state={compare} />
      </div>

      {selected.length > 0 && (
        <div className={styles.compareBar}>
          <div className={styles.compareInner}>
            <p>
              {selected.length}件を選択中
              {gpu === false && (
                <span className={styles.compareNote}>
                  この端末やブラウザでは GPU を使えないため、AI 比較を使えません（WebGPU 対応の
                  Chrome や Safari で開いてください）。
                </span>
              )}
              {gpu && !cached && (
                <span className={styles.compareNote}>
                  初回は AI のモデル（約2.2GB）をダウンロードします。Wi-Fi で使ってください。
                </span>
              )}
            </p>
            <div className={styles.compareActions}>
              <button type="button" className={styles.clear} onClick={() => setSelected([])}>
                選択を解除
              </button>
              <button
                type="button"
                className={styles.compareButton}
                onClick={onCompare}
                disabled={selected.length < 2 || !gpu || comparing}
              >
                {comparing
                  ? "比較中"
                  : selected.length < 2
                    ? "2件以上選んでください"
                    : "仕様を比べる"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
