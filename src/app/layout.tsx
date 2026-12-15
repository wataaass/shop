import type { Metadata, Viewport } from "next";
import { Barlow_Condensed } from "next/font/google";
import "./globals.css";

// 値札の数字に使う、幅の狭い太字
const priceFont = Barlow_Condensed({
  variable: "--font-price",
  subsets: ["latin"],
  weight: ["600", "700"],
});

export const metadata: Metadata = {
  title: "ねふだ | 価格と仕様をまとめて比較",
  description:
    "商品名で検索すると、複数のショッピングサイトの価格を並べ、仕様の違いを端末の中の AI で比べます。",
};

export const viewport: Viewport = {
  themeColor: "#f4f6f8",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ja" className={priceFont.variable}>
      <body>{children}</body>
    </html>
  );
}
