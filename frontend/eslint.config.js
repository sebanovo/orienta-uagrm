import js from "@eslint/js";
import jsxA11y from "eslint-plugin-jsx-a11y";
import reactHooks from "eslint-plugin-react-hooks";
import globals from "globals";
import tseslint from "typescript-eslint";

// FSD: cada capa solo importa de capas estrictamente inferiores.
const LAYERS = ["app", "pages", "widgets", "features", "entities", "shared"];

const fsdRules = LAYERS.slice(1).map((layer, index) => ({
  files: [`src/${layer}/**/*.{ts,tsx}`],
  rules: {
    "no-restricted-imports": [
      "error",
      {
        patterns: [
          {
            // `shared` no tiene slices: puede importarse a sí misma.
            group: LAYERS.slice(
              0,
              layer === "shared" ? index + 1 : index + 2,
            ).map((blocked) => `@/${blocked}/**`),
            message: `FSD: ${layer} solo importa de capas inferiores.`,
          },
        ],
      },
    ],
  },
}));

export default tseslint.config(
  { ignores: ["dist", "node_modules"] },
  js.configs.recommended,
  tseslint.configs.strict,
  jsxA11y.flatConfigs.recommended,
  reactHooks.configs.flat.recommended,
  { languageOptions: { globals: globals.browser } },
  fsdRules,
);
