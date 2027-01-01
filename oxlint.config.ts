import { defineConfig, type OxlintOverride } from 'oxlint'

/**
 * Lint rules, and the layer boundaries from AGENTS.md as `no-restricted-imports`.
 * An override replaces the rule's options instead of merging them, so each layer
 * lists every pattern that applies to it.
 */

type Pattern = { group: string[]; message: string }

const routes: Pattern = {
  group: ['@/routes/**', '**/routes/**'],
  message: 'Routes are the top layer; nothing imports them.',
}

const features: Pattern = {
  group: ['@/features/**'],
  message: 'Shared layers (lib, ui) must not depend on features.',
}

const react: Pattern = {
  group: ['react', 'react-dom', 'react/*'],
  message: 'This layer must stay framework-free.',
}

const productFeatures = ['workspace', 'cheatsheet', 'guides']

const productFeaturesFromFoundation: Pattern = {
  group: productFeatures.flatMap((name) => [`@/features/${name}/**`, `**/features/${name}/**`]),
  message:
    'Foundation features (markdown, editor, theme, site) must not depend on product features (workspace, cheatsheet, guides).',
}

const restrictImports = (files: string[], patterns: Pattern[]): OxlintOverride => ({
  files,
  rules: { 'no-restricted-imports': ['error', { patterns }] },
})

const productFeature = (name: string) =>
  restrictImports(
    [`src/features/${name}/**`],
    [
      routes,
      {
        group: productFeatures
          .filter((other) => other !== name)
          .map((other) => `@/features/${other}/**`),
        message: 'Product features are independent of each other.',
      },
    ],
  )

export default defineConfig({
  plugins: ['typescript', 'unicorn', 'oxc', 'react', 'import', 'jsx-a11y', 'vitest'],
  categories: {
    correctness: 'error',
    suspicious: 'warn',
    perf: 'warn',
  },
  env: {
    browser: true,
    es2024: true,
  },
  rules: {
    'react/react-in-jsx-scope': 'off',
    'react/rules-of-hooks': 'error',
    'react/exhaustive-deps': 'warn',
    'typescript/consistent-type-imports': ['error', { fixStyle: 'inline-type-imports' }],
    'typescript/no-floating-promises': 'error',
    'typescript/no-misused-promises': ['error', { checksVoidReturn: { attributes: false } }],
    'typescript/array-type': ['error', { default: 'array-simple' }],
    'import/no-cycle': 'error',
    'unicorn/no-array-sort': 'off',
    'jsx-a11y/no-autofocus': 'off',
    'jsx-a11y/no-noninteractive-tabindex': ['error', { roles: ['tabpanel', 'separator'] }],
    'typescript/no-unsafe-type-assertion': 'off',
    'typescript/consistent-return': 'off',
    'unicorn/require-post-message-target-origin': 'off',
    'eslint/no-await-in-loop': 'off',
    'jsx-a11y/prefer-tag-over-role': 'off',
    'react/no-array-index-key': 'off',
    'import/no-named-as-default-member': 'off',
    'react/jsx-no-constructed-context-values': 'off',
  },
  ignorePatterns: ['dist', '.tanstack', '.cloudflare', 'public', '**/*.gen.ts'],
  overrides: [
    restrictImports(
      ['src/lib/**'],
      [
        routes,
        features,
        { group: ['@/ui/**'], message: 'lib/ is framework-free helpers; it must not import UI.' },
        react,
      ],
    ),
    restrictImports(['src/ui/**'], [routes, features]),
    restrictImports(
      [
        'src/features/markdown/**',
        'src/features/editor/**',
        'src/features/theme/**',
        'src/features/site/**',
      ],
      [routes, productFeaturesFromFoundation],
    ),
    restrictImports(
      ['src/features/markdown/engine/**'],
      [
        routes,
        productFeaturesFromFoundation,
        react,
        {
          group: [
            '../render/**',
            '../worker/**',
            '**/render/**',
            '**/worker/**',
            '@/features/**',
            '@/ui/**',
          ],
          message:
            'The markdown engine is pure: it runs in a worker, on the server and in tests. No React, UI or other features.',
        },
      ],
    ),
    ...productFeatures.map(productFeature),
    {
      files: ['src/ui/input-group.tsx'],
      rules: {
        'jsx-a11y/click-events-have-key-events': 'off',
        'jsx-a11y/no-noninteractive-element-interactions': 'off',
      },
    },
    {
      files: ['src/ui/toast.tsx'],
      rules: { 'react/no-object-type-as-default-prop': 'off' },
    },
  ],
})
