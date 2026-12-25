import js from '@eslint/js';
import * as strudelCore from '@strudel/core';
import * as strudelMini from '@strudel/mini';
import * as strudelTonal from '@strudel/tonal';
import prettier from 'eslint-config-prettier';
import preferArrowFunctions from 'eslint-plugin-prefer-arrow-functions';
import globals from 'globals';

// The song runs in the Strudel REPL, which exposes these as globals.
const strudelGlobals = Object.fromEntries(
  [
    ...Object.keys(strudelCore),
    ...Object.keys(strudelMini),
    ...Object.keys(strudelTonal),
    'samples',
  ].map((name) => [name, 'readonly']),
);

export default [
  { ignores: ['node_modules/', 'index.html'] },
  js.configs.recommended,
  prettier,
  {
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: globals.node,
    },
    plugins: { 'prefer-arrow-functions': preferArrowFunctions },
    rules: {
      // Must come after eslint-config-prettier, which turns it off.
      curly: ['error', 'all'],
      // Prettier wraps code at 80; this catches comments it leaves alone.
      'max-len': [
        'error',
        {
          code: 80,
          tabWidth: 2,
          ignoreStrings: true,
          ignoreTemplateLiterals: true,
          ignoreUrls: true,
        },
      ],
      // `const f = () => …` over `function f() {}`, unless it uses `this`.
      'prefer-arrow-functions/prefer-arrow-functions': [
        'error',
        { returnStyle: 'unchanged' },
      ],
      eqeqeq: 'error',
      'no-multi-assign': 'error',
      'no-var': 'error',
      'object-shorthand': 'error',
      'prefer-const': 'error',
      'prefer-destructuring': ['error', { array: false, object: true }],
      'prefer-template': 'error',
    },
  },
  {
    files: ['smalltown-boy.js'],
    languageOptions: {
      globals: { ...globals.browser, ...strudelGlobals },
    },
  },
];
