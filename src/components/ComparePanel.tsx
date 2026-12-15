import type { CompareResult } from "@/lib/compare";
import type { Offer } from "@/lib/types";
import { SOURCE_LABEL } from "@/lib/types";
import styles from "./ComparePanel.module.css";

export type CompareState =
  | { phase: "idle" }
  | { phase: "loading"; text: string; progress: number }
  | { phase: "done"; offers: Offer[]; result: CompareResult }
  | { phase: "error"; message: string };

export function ComparePanel({ state }: { state: CompareState }) {
  if (state.phase === "idle") return null;

  return (
    <section className={styles.panel} aria-labelledby="compare-heading" aria-live="polite">
      <h2 id="compare-heading" className={styles.heading}>
        仕様の比較
      </h2>

      {state.phase === "loading" && (
        <div className={styles.loading}>
          <progress max={1} value={state.progress || undefined} className={styles.bar} />
          <p>{state.text}</p>
        </div>
      )}

      {state.phase === "error" && <p className={styles.error}>{state.message}</p>}

      {state.phase === "done" && (
        <>
          {state.result.summary && <p className={styles.summary}>{state.result.summary}</p>}
          <div className={styles.scroll}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col" className={styles.corner}>
                    項目
                  </th>
                  {state.offers.map((o) => (
                    <th scope="col" key={o.id}>
                      <a href={o.url} target="_blank" rel="noopener noreferrer">
                        {o.title}
                      </a>
                      <span className={styles.colMeta}>
                        {SOURCE_LABEL[o.source]}　¥{o.price.toLocaleString("ja-JP")}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {state.result.specs.map((row) => (
                  <tr key={row.name}>
                    <th scope="row">{row.name}</th>
                    {row.values.map((v, i) => (
                      <td key={i} className={v === "不明" ? styles.unknown : undefined}>
                        {v}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {state.result.specs.length === 0 && (
            <p className={styles.error}>
              商品の説明から仕様を読み取れませんでした。説明が詳しい商品を選ぶと比べやすくなります。
            </p>
          )}
          <p className={styles.note}>
            各店の商品説明をもとに、この端末の中の AI
            がまとめた結果です。間違いがあるかもしれないので、買う前に商品ページで確かめてください。
          </p>
        </>
      )}
    </section>
  );
}
