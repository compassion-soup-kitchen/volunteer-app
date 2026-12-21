// https://docs.expo.dev/guides/using-eslint/
const expoConfig = require('eslint-config-expo/flat');

module.exports = [
  ...expoConfig,
  // Pin React version to skip eslint-plugin-react's auto-detection,
  // which calls the removed context.getFilename() API on ESLint 10.
  {
    settings: {
      react: { version: '19' },
    },
  },
  {
    ignores: ['dist/*', '.expo/*', 'node_modules/*', 'scripts/*'],
  },
];
