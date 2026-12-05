import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";
import nextVitals from "eslint-config-next/core-web-vitals";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Next 16 eslint-config-next exports flat config directly; fallback cleanly if needed
const eslintConfig = Array.isArray(nextVitals)
  ? [
      ...nextVitals,
      {
        ignores: [".next/**", "out/**", "build/**", "next-env.d.ts", ".agents/**"],
      },
    ]
  : new FlatCompat({ baseDirectory: __dirname }).extends("next/core-web-vitals");

export default eslintConfig;
