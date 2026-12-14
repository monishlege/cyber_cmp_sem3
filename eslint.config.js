import eslint from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import tseslint from 'typescript-eslint'

export default tseslint.config(
  { ignores: ['dist/**', 'frontend/dist/**', 'android/**', 'node_modules/**', 'frontend/vite.config.js', 'frontend/src/lib/**/*.js'] },
  eslint.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['frontend/src/**/*.{ts,tsx}'],
    languageOptions: { globals: globals.browser },
    plugins: { 'react-hooks': reactHooks },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
    },
  },
  {
    files: ['frontend/vite.config.ts', 'frontend/postcss.config.js', 'frontend/tailwind.config.js', 'backend/**/*.ts', 'api/**/*.ts', 'frontend/tests/**/*.cjs'],
    languageOptions: { globals: globals.node },
  },
  {
    files: ['frontend/tests/**/*.cjs'],
    rules: { '@typescript-eslint/no-require-imports': 'off' },
  },
)
