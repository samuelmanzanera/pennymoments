// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*'],
    rules: {
      // French UI copy uses raw apostrophes in JSX text (l'appareil, d'accès).
      'react/no-unescaped-entities': 'off',
    },
  },
]);
