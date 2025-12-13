// eslint.config.mjs
import js from "@eslint/js";
import globals from "globals";
import { defineConfig } from "eslint/config";
import tseslint from "typescript-eslint";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";

export default defineConfig(
  js.configs.recommended,
  tseslint.configs.recommended,
  {
    files: ["**/*.{js,jsx,ts,tsx}"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      globals: globals.browser,
    },
    plugins: {
      "react-hooks": reactHooks,
      "react-refresh": reactRefresh,
    },
    rules: {
      // React Hooks + React Compiler diagnostics:
      ...(reactHooks.configs["recommended-latest"]?.rules ??
        reactHooks.configs.recommended.rules),

      // Vite React refresh safety rule:
      "react-refresh/only-export-components": ["warn", { allowConstantExport: true }],
    },
  },
  { ignores: ["dist", "node_modules"] }
);
