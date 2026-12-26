import js from '@eslint/js'
import { defineConfig, globalIgnores } from 'eslint/config'
import vue from 'eslint-plugin-vue'
import globals from 'globals'
import ts from 'typescript-eslint'
import vueParser from 'vue-eslint-parser'

export default defineConfig(
  globalIgnores(['dist/', 'dist-showcase/', 'coverage/', 'public/', 'playwright-report/', 'test-results/']),
  js.configs.recommended,
  {
    files: ['**/*.{ts,vue}'],
    extends: [ts.configs.recommended],
  },
  vue.configs['flat/essential'],
  {
    files: ['**/*.vue'],
    languageOptions: {
      parser: vueParser,
      parserOptions: { parser: ts.parser, extraFileExtensions: ['.vue'] },
    },
  },
  { files: ['src/**/*.{js,ts,vue}'], languageOptions: { globals: globals.browser } },
  { files: ['*.config.*', 'tests/**/*.mjs'], languageOptions: { globals: globals.node } },
)
