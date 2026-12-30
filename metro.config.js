const path = require('path');
const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');

const adminPanelPath = path.resolve(__dirname, 'admin-panel').replace(/\\/g, '/');
const adminPanelRegex = new RegExp(
  `^${adminPanelPath.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(/.*)?$`,
);

/**
 * Metro configuration
 * https://reactnative.dev/docs/metro
 *
 * @type {import('@react-native/metro-config').MetroConfig}
 */
const config = {
  resolver: {
    blockList: [adminPanelRegex],
  },
};

module.exports = mergeConfig(getDefaultConfig(__dirname), config);
