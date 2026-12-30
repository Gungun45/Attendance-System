module.exports = {
  preset: 'react-native',
  setupFiles: ['<rootDir>/jest.setup.js'],
  testPathIgnorePatterns: ['/node_modules/', '/admin-panel/'],
  transformIgnorePatterns: [
    'node_modules/(?!(react-native|@react-native|@react-navigation|react-native-safe-area-context|react-native-screens|react-native-svg|lucide-react-native|react-native-mmkv|react-native-nitro-modules|@reduxjs/toolkit|react-redux|immer)/)',
  ],
};
