import type { Offer } from "@/lib/types";
import { SOURCE_LABEL } from "@/lib/types";
import { PriceTag } from "./PriceTag";
import styles from "./OfferRow.module.css";

export function OfferRow({
  offer,
  cheapest,
  selected,
  selectDisabled,
  onToggle,
}: {
  offer: Offer;
  cheapest: boolean;
  selected: boolean;
  selectDisabled: boolean;
  onToggle: () => void;
}) {
  const checkboxId = `select-${offer.id}`;
  return (
    <li className={selected ? `${styles.row} ${styles.selected}` : styles.row}>
      <input
        id={checkboxId}
        type="checkbox"
        className={styles.check}
        checked={selected}
        disabled={selectDisabled && !selected}
        onChange={onToggle}
      />
      <label htmlFor={checkboxId} className="visually-hidden">
        比較に追加: {offer.title}
      </label>
      <div className={styles.thumb}>
        {offer.imageUrl ? (
          // 外部の商品画像は数が多く大きさもまちまちなので、最適化せずにそのまま表示する
          // eslint-disable-next-line @next/next/no-img-element
          <img src={offer.imageUrl} alt="" loading="lazy" />
        ) : (
          <span aria-hidden="true">画像なし</span>
        )}
      </div>
      <div className={styles.body}>
        <a className={styles.title} href={offer.url} target="_blank" rel="noopener noreferrer">
          {offer.title}
        </a>
        <p className={styles.meta}>
          <span className={styles.source} data-source={offer.source}>
            {SOURCE_LABEL[offer.source]}
          </span>
          <span>{offer.shopName}</span>
          {offer.reviewAverage !== null && (
            <span>
              評価 {offer.reviewAverage.toFixed(1)}（{offer.reviewCount.toLocaleString("ja-JP")}件）
            </span>
          )}
        </p>
      </div>
      <PriceTag price={offer.price} shipping={offer.shipping} cheapest={cheapest} />
    </li>
  );
}
