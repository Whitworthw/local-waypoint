// The rules behind docs/standards.md. `npm run lint` has to finish without a single message.
import fs from 'node:fs'
import { parse } from 'acorn'
import js from '@eslint/js'
import a11y from 'eslint-plugin-jsx-a11y'
import hooks from 'eslint-plugin-react-hooks'
import react from 'eslint-plugin-react'
import globals from 'globals'

const readonly = (names) => Object.fromEntries(names.map((name) => [name, 'readonly']))
// The build fills these in. See scripts/build.cjs.
const built = readonly([
  'APP_NAME',
  'APP_VERSION',
  'NOTICES',
  'WEB_EDITION',
  'SITE_ROOT',
  'RUNTIME',
  'SQL_ENGINE',
  'PY_ENGINE',
  'DRILLS',
])
// The scripts of the practice lab share one scope, in the order of scripts/practice.cjs. Reading the
// names from the files means that a misspelled one is still an error.
const folder = new URL('lab/', import.meta.url)
const topLevel = (file) =>
  parse(fs.readFileSync(new URL(file, folder), 'utf8'), { ecmaVersion: 'latest' }).body.flatMap((node) =>
    node.declarations ? node.declarations.map((d) => d.id.name) : node.id ? [node.id.name] : [],
  )
const lab = fs.readdirSync(folder).filter((file) => file.endsWith('.js'))
// `solve` is the learner’s function, put in front of the test code in a worker.
const shared = Object.fromEntries([...lab.flatMap(topLevel), 'solve'].map((name) => [name, 'writable']))

const strict = {
  eqeqeq: ['error', 'always', { null: 'ignore' }],
  'no-var': 'error',
  'prefer-const': ['error', { destructuring: 'all' }],
  'object-shorthand': 'error',
  'no-eval': 'error',
  'no-implied-eval': 'error',
  'no-new-func': 'error',
  'no-script-url': 'error',
  'no-throw-literal': 'error',
  'no-useless-return': 'error',
  'no-else-return': 'error',
  'no-lonely-if': 'error',
  'no-unused-vars': ['error', { args: 'after-used', caughtErrors: 'none', ignoreRestSiblings: true }],
  'no-empty': ['error', { allowEmptyCatch: true }],
  // Python, SQL and job ads contain control characters on purpose.
  'no-control-regex': 'off',
}

export default [
  { ignores: ['node_modules/', 'dist/', 'site/', 'artifacts/'] },
  { linterOptions: { reportUnusedDisableDirectives: 'error' } },
  js.configs.recommended,
  { rules: strict },
  {
    files: ['course/**/*.{js,jsx}'],
    languageOptions: {
      globals: { ...globals.browser, ...built },
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
  },
  { files: ['course/**/*.jsx'], ...react.configs.flat.recommended },
  {
    files: ['course/**/*.jsx'],
    plugins: { 'react-hooks': hooks, 'jsx-a11y': a11y },
    settings: { react: { version: '19' } },
    rules: {
      ...a11y.flatConfigs.strict.rules,
      'react-hooks/rules-of-hooks': 'error',
      'react/react-in-jsx-scope': 'off',
      'react/prop-types': 'off',
      'react/no-unescaped-entities': 'off',
      // Focus only moves to a new field after someone asked for it, such as “Next question”.
      'jsx-a11y/no-autofocus': 'off',
      // Long code and tables scroll, so the keyboard has to reach them.
      'jsx-a11y/no-noninteractive-tabindex': [
        'error',
        { tags: ['pre', 'ol'], roles: ['tabpanel', 'group', 'region', 'log'] },
      ],
      'jsx-a11y/label-has-associated-control': ['error', { depth: 4, controlComponents: ['Text'] }],
    },
  },
  {
    files: ['lab/**/*.js'],
    languageOptions: { sourceType: 'script', globals: { ...globals.browser, ...shared } },
    rules: {
      'no-redeclare': 'off',
      'no-unused-vars': ['error', { vars: 'local', caughtErrors: 'none', ignoreRestSiblings: true }],
    },
  },
  { files: ['*.mjs'], languageOptions: { globals: globals.node } },
  { files: ['**/*.cjs'], languageOptions: { sourceType: 'commonjs', globals: globals.node } },
  {
    // These run lesson code on purpose, and hand functions to a page in a test browser.
    files: ['tests/**/*.cjs', 'scripts/bank.cjs'],
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
    rules: { 'no-new-func': 'off' },
  },
]
