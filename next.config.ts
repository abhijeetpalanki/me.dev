import type { NextConfig } from "next";

/** The preview is one page that has to work from any folder, so its files are asked for with a relative address. */
const preview = process.env.NEXT_PUBLIC_PREVIEW === "1";

const config: NextConfig = {
  output: "export",
  reactStrictMode: true,
  poweredByHeader: false,
  images: { unoptimized: true },
  ...(preview ? { assetPrefix: "./", distDir: ".next-preview" } : {}),
};

export default config;
