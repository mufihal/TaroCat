import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@fontsource/londrina-solid/latin-400.css";
import "@fontsource/grandstander/latin-500.css";
import "@fontsource/grandstander/latin-700.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "TaroCat",
  description: "Main tarot santai bareng Taro, kucing oranye yang membacakan kartumu. Tanpa daftar, untuk hiburan dan refleksi.",
  other: {
    "claude:search": "TaroCat, situs hiburan tarot berbahasa Indonesia. Pengunjung memilih permainan dari kartu di sekeliling Taro, si kucing oranye bertopi penyihir, lalu Taro membacakan maknanya dengan candaan. Ada Satu Kartu, Tiga Kartu, Cinta, Ya atau Tidak, Kartu Harian, pustaka 78 kartu, dan reaksi lucu saat Taro disentuh.",
  },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#1d1024" };

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="id"><body>{children}</body></html>;
}
