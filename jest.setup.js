/* eslint-env jest */

jest.mock('react-native-mmkv', () => {
  const stores = new Map();

  return {
    createMMKV: ({ id = 'default' } = {}) => {
      if (!stores.has(id)) {
        stores.set(id, new Map());
      }
      const store = stores.get(id);
      return {
        getString: key => {
          const value = store.get(key);
          return typeof value === 'string' ? value : undefined;
        },
        getNumber: key => {
          const value = store.get(key);
          return typeof value === 'number' ? value : undefined;
        },
        getBoolean: key => {
          const value = store.get(key);
          return typeof value === 'boolean' ? value : undefined;
        },
        set: (key, value) => {
          store.set(key, value);
        },
        contains: key => store.has(key),
        remove: key => {
          store.delete(key);
        },
        clearAll: () => {
          store.clear();
        },
      };
    },
  };
});

jest.mock('lucide-react-native', () => {
  const React = require('react');
  const { View } = require('react-native');
  return new Proxy(
    {},
    {
      get: (_target, prop) => {
        if (prop === '__esModule') {
          return true;
        }
        return props => React.createElement(View, props);
      },
    },
  );
});

jest.mock('react-native-svg', () => {
  const React = require('react');
  const { View } = require('react-native');
  const MockSvg = props => React.createElement(View, props, props.children);
  return {
    __esModule: true,
    default: MockSvg,
    Svg: MockSvg,
    Path: MockSvg,
    Rect: MockSvg,
    Circle: MockSvg,
    G: MockSvg,
    Line: MockSvg,
  };
});

jest.mock('@react-native-community/geolocation', () => ({
  __esModule: true,
  default: {
    getCurrentPosition: jest.fn(),
    watchPosition: jest.fn(),
    clearWatch: jest.fn(),
    stopObserving: jest.fn(),
    requestAuthorization: jest.fn(),
    setRNConfiguration: jest.fn(),
  },
}));

jest.mock('react-native-vision-camera', () => ({
  useCameraPermission: () => ({
    status: 'not-determined',
    hasPermission: false,
    canRequestPermission: true,
    requestPermission: jest.fn(async () => false),
  }),
  useCameraDevice: () => undefined,
  Camera: () => null,
}));

jest.mock('react-native-vision-camera-face-detector', () => ({
  Camera: () => null,
}));

jest.mock(
  '@env',
  () => ({
    SUPABASE_URL: 'https://test.supabase.co',
    SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test_key',
  }),
  { virtual: true },
);

jest.mock('react-native-url-polyfill/auto', () => ({}));
