import js from '@eslint/js'
import globals from 'globals'
import react from 'eslint-plugin-react'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    plugins: { react },
    settings: { react: { version: 'detect' } },
    rules: {
      // ADM-003: `{count && <X/>}` renders a literal "0" when count is 0.
      // Write `!!x && <X/>` or `count > 0 && <X/>` (or a ternary) so a 0 can never render.
      'react/jsx-no-leaked-render': ['error', { validStrategies: ['coerce', 'ternary'] }],
    },
  },
])
