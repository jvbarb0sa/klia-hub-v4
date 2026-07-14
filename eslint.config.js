import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import tseslint from "typescript-eslint";

/**
 * Regra anti-regressão do Design System.
 * Bloqueia cores diretas em JSX (className/style) fora dos tokens do DS:
 *   - literais hex (#fff, #d33f12…)
 *   - funções rgb()/rgba()/hsl()/hsla()
 *   - utilitários Tailwind arbitrários de cor: bg-[#…], text-[rgb(…)]
 *   - branco/preto crus: text-white, bg-black, border-white, etc.
 *   - toda a família red-*  (KLIA usa laranja primário; vermelho só via tokens semânticos como destructive)
 *
 * Se precisar de um caso legítimo (ex.: componente shadcn/ui), adicione um
 * `// eslint-disable-next-line no-restricted-syntax` explicando o motivo.
 */
const RAW_COLOR_REGEX =
  "(#[0-9a-fA-F]{3,8}\\b" +
  "|\\b(?:rgba?|hsla?)\\s*\\(" +
  "|-\\[(?:#|rgb|hsl)" +
  "|\\b(?:text|bg|border|ring|fill|stroke|from|via|to|divide|placeholder|outline)-(?:white|black)\\b" +
  "|\\bred-\\d{2,3}\\b)";

const noRawColorMessage =
  "Design System: use tokens semânticos (bg-primary, text-foreground, border-border…) em vez de cores diretas (hex/rgb/hsl, text-white/bg-black, red-*). Se realmente precisar, use eslint-disable-next-line com justificativa.";

const noRawColorRules = {
  "no-restricted-syntax": [
    "error",
    {
      selector: `JSXAttribute[name.name=/^(className|class)$/] Literal[value=/${RAW_COLOR_REGEX}/]`,
      message: noRawColorMessage,
    },
    {
      selector: `JSXAttribute[name.name=/^(className|class)$/] TemplateElement[value.raw=/${RAW_COLOR_REGEX}/]`,
      message: noRawColorMessage,
    },
    {
      selector: `JSXAttribute[name.name='style'] Literal[value=/${RAW_COLOR_REGEX}/]`,
      message: noRawColorMessage,
    },
    {
      selector: `JSXAttribute[name.name='style'] Property[key.name=/^(color|background|backgroundColor|border|borderColor|fill|stroke)$/] Literal[value=/${RAW_COLOR_REGEX}/]`,
      message: noRawColorMessage,
    },
  ],
};

export default tseslint.config(
  { ignores: ["dist"] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    plugins: {
      "react-hooks": reactHooks,
      "react-refresh": reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      "react-refresh/only-export-components": ["warn", { allowConstantExport: true }],
      "@typescript-eslint/no-unused-vars": "off",
      "@typescript-eslint/no-explicit-any": "warn",
      "@typescript-eslint/no-empty-object-type": "off",
      "@typescript-eslint/no-require-imports": "off",
      "@typescript-eslint/ban-ts-comment": "warn",
      ...noRawColorRules,
    },
  },
  {
    // Primitivos shadcn/ui e integrações auto-geradas: rule off (código de terceiros / gerado).
    files: [
      "src/components/ui/**",
      "src/integrations/**",
      "supabase/**",
    ],
    rules: { "no-restricted-syntax": "off" },
  },
  {
    // O.M.N.I. — superfície deliberadamente FORA do tema: é sempre preta, nos dois
    // modos, como a sidebar. Não é produto, é sala de máquinas. Usar tokens aqui
    // faria a Batcaverna virar branca no light mode, que é justamente o que não
    // queremos. As cores fixas são projeto, não descuido.
    files: [
      "src/components/omni/**",
      "src/pages/internal/OmniHQ.tsx",
    ],
    rules: { "no-restricted-syntax": "off" },
  },
);
