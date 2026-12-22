// The TV runs Chromium 56 (Tizen 4), so everything under src/js must stay plain ES5 script.
import js from '@eslint/js';
import globals from 'globals';
import nounsanitized from 'eslint-plugin-no-unsanitized';

export default [
  { ignores: ['build/', 'dist/', 'src/js/config.js'] },
  js.configs.recommended,
  {
    files: ['src/js/**/*.js'],
    plugins: { 'no-unsanitized': nounsanitized },
    languageOptions: {
      ecmaVersion: 5,
      sourceType: 'script',
      globals: {
        ...globals.browser,
        Promise: 'readonly', // present in Chromium 56 even though it isn't ES5
        tizen: 'readonly',
        CONFIG: 'readonly',
        Platform: 'readonly',
        Widgets: 'readonly'
      }
    },
    rules: {
      'no-unsanitized/method': 'error',
      'no-unsanitized/property': 'error',
      'no-eval': 'error',
      'no-implied-eval': 'error',
      'no-new-func': 'error',
      'no-script-url': 'error',
      // Each file defines one global that the next file uses.
      'no-redeclare': ['error', { builtinGlobals: false }],
      'no-unused-vars': ['error', { varsIgnorePattern: '^(CONFIG|Platform|Widgets)$', caughtErrors: 'none' }]
    }
  },
  { files: ['tools/**/*.mjs'], languageOptions: { globals: globals.node } }
];
