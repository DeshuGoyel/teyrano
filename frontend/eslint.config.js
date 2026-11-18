import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import tseslint from "typescript-eslint";

// Lint scope is the TypeScript source the console actually ships. The public
// marketing pages under public/ are plain HTML verified by scripts/design_audit.py,
// and dist/ is generated output - neither belongs in a source lint.
export default tseslint.config(
  {
    ignores: ["dist/**", "node_modules/**", "public/**", "*.config.js", "*.config.ts"],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["src/**/*.{ts,tsx}", "e2e/**/*.ts", "functions/**/*.js", "worker/**/*.js"],
    languageOptions: {
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    plugins: { "react-hooks": reactHooks },
    rules: {
      ...reactHooks.configs.recommended.rules,
      // `any` is used deliberately at the API boundary (payloads are re-typed by
      // callers); it is a smell to review in a PR, not a build breaker.
      "@typescript-eslint/no-explicit-any": "warn",
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
    },
  },
);
