import type { Shipping } from "@/lib/types";
import styles from "./PriceTag.module.css";

const SHIPPING_LABEL: Record<Shipping, string> = {
  free: "送料無料",
  extra: "送料別",
  unknown: "送料は店舗で確認",
};

export function PriceTag({
  price,
  shipping,
  cheapest,
}: {
  price: number;
  shipping: Shipping;
  cheapest: boolean;
}) {
  return (
    <div className={cheapest ? `${styles.tag} ${styles.cheapest}` : styles.tag}>
      {cheapest && <span className={styles.badge}>最安</span>}
      <span className={styles.price}>
        <span className={styles.yen}>¥</span>
        {price.toLocaleString("ja-JP")}
      </span>
      <span className={styles.shipping}>{SHIPPING_LABEL[shipping]}</span>
    </div>
  );
}
