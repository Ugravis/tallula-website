import next from "eslint-config-next/core-web-vitals";
import ts from "eslint-config-next/typescript";

const config = [
  { ignores: [".next/**", "dist/**", "maquettes/**", "private/**", "data/**", "next-env.d.ts", "test-results/**", "playwright-report/**"] },
  ...next,
  ...ts,
  { rules: { "@next/next/no-img-element": "off" } },
];
export default config;
