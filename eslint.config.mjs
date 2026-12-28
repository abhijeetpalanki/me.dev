import next from "eslint-config-next/core-web-vitals";
import typescript from "eslint-config-next/typescript";

const config = [
  ...next,
  ...typescript,
  { ignores: [".next/**", ".next-preview/**", "out/**", "node_modules/**", "next-env.d.ts"] },
  // the 3D code is written tightly, with short circuits for small steps
  { files: ["src/world/*.js"], rules: { "@typescript-eslint/no-unused-expressions": "off" } },
  { files: ["src/**/*.{ts,tsx}"], rules: { "@typescript-eslint/no-explicit-any": "error" } },
];

export default config;
