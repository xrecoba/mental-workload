export default [
  {
    files: ['**/*.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'script',
      globals: {
        window:           'readonly',
        document:         'readonly',
        URL:              'readonly',
        requestAnimationFrame: 'readonly',
      },
    },
    rules: {
      'no-unused-vars':    'warn',
      'no-undef':          'error',
      'eqeqeq':            'error',
      'no-var':            'error',
      'prefer-const':      'warn',
      'no-console':        'off',
    },
  },
];
