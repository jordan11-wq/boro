import js from '@eslint/js';
import prettierConfig from 'eslint-config-prettier';
import reactPlugin from 'eslint-plugin-react';
import reactHooksPlugin from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const CROSS_APP_MESSAGE =
  "Une appli n'importe jamais le code d'une autre appli. Placer le code partagé dans packages/.";

const SHARED_APP_RESTRICTED_PATHS = [
  { name: '@boro/client', message: CROSS_APP_MESSAGE },
  { name: '@boro/livreur', message: CROSS_APP_MESSAGE },
  { name: '@boro/admin', message: CROSS_APP_MESSAGE },
  { name: '@boro/site', message: CROSS_APP_MESSAGE },
];

const SHARED_APP_RESTRICTED_PATTERNS = [
  '@boro/client/*',
  '@boro/livreur/*',
  '@boro/admin/*',
  '@boro/site/*',
  '../../apps/*',
  '../../apps/**',
  '../../../apps/*',
  '../../../apps/**',
  '**/apps/client/**',
  '**/apps/livreur/**',
  '**/apps/admin/**',
  '**/apps/site/**',
];

export default tseslint.config(
  {
    ignores: [
      '**/node_modules/**',
      '**/.next/**',
      '**/out/**',
      '**/.turbo/**',
      '**/dist/**',
      '**/coverage/**',
      '**/android/**',
      '**/ios/**',
      'backend/**',
      '**/next-env.d.ts',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx,mts,js,jsx,mjs,cjs}'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: {
        ...globals.browser,
        ...globals.node,
        ...globals.es2022,
      },
    },
    plugins: {
      react: reactPlugin,
      'react-hooks': reactHooksPlugin,
    },
    settings: {
      react: {
        version: 'detect',
      },
    },
    rules: {
      'react/react-in-jsx-scope': 'off',
      'react/prop-types': 'off',
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      '@typescript-eslint/consistent-type-imports': [
        'error',
        { prefer: 'type-imports', fixStyle: 'inline-type-imports' },
      ],
    },
  },
  {
    files: ['apps/client/**/*.{ts,tsx,js,jsx,mjs,cjs}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: SHARED_APP_RESTRICTED_PATHS,
          patterns: [
            {
              group: [
                ...SHARED_APP_RESTRICTED_PATTERNS,
                '../livreur/**',
                '../admin/**',
                '../site/**',
              ],
              message: CROSS_APP_MESSAGE,
            },
          ],
        },
      ],
    },
  },
  {
    files: ['apps/livreur/**/*.{ts,tsx,js,jsx,mjs,cjs}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: SHARED_APP_RESTRICTED_PATHS,
          patterns: [
            {
              group: [
                ...SHARED_APP_RESTRICTED_PATTERNS,
                '../client/**',
                '../admin/**',
                '../site/**',
              ],
              message: CROSS_APP_MESSAGE,
            },
          ],
        },
      ],
    },
  },
  {
    files: ['apps/admin/**/*.{ts,tsx,js,jsx,mjs,cjs}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: SHARED_APP_RESTRICTED_PATHS,
          patterns: [
            {
              group: [
                ...SHARED_APP_RESTRICTED_PATTERNS,
                '../client/**',
                '../livreur/**',
                '../site/**',
              ],
              message: CROSS_APP_MESSAGE,
            },
          ],
        },
      ],
    },
  },
  {
    files: ['apps/site/**/*.{ts,tsx,js,jsx,mjs,cjs}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: SHARED_APP_RESTRICTED_PATHS,
          patterns: [
            {
              group: [
                ...SHARED_APP_RESTRICTED_PATTERNS,
                '../client/**',
                '../livreur/**',
                '../admin/**',
              ],
              message: CROSS_APP_MESSAGE,
            },
          ],
        },
      ],
    },
  },
  {
    files: ['packages/**/*.{ts,tsx,js,jsx,mjs,cjs}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: SHARED_APP_RESTRICTED_PATHS,
          patterns: [
            {
              group: SHARED_APP_RESTRICTED_PATTERNS,
              message: "Un package partagé ne doit jamais importer le code d'une appli.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ['packages/core/**/*.{ts,tsx,js,jsx,mjs,cjs}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            ...SHARED_APP_RESTRICTED_PATHS,
            {
              name: '@boro/ui',
              message: 'packages/core doit rester indépendant de la couche UI (@boro/ui).',
            },
          ],
          patterns: [
            {
              group: [...SHARED_APP_RESTRICTED_PATTERNS, '@boro/ui/*'],
              message: 'packages/core doit rester indépendant des applis et de @boro/ui.',
            },
          ],
        },
      ],
    },
  },
  prettierConfig,
);
