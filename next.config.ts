import type { NextConfig } from "next";

// Situs statis: `npm run build` menghasilkan folder out/ yang bisa ditaruh di hosting mana pun.
// TAROCAT_PREFIX=./ dipakai kalau situsnya tidak berada di akar domain.
const config: NextConfig = {
  output: "export",
  images: { unoptimized: true },
  assetPrefix: process.env.TAROCAT_PREFIX || undefined,
  devIndicators: false,
};

export default config;
