module.exports = {
  testEnvironment: 'node',
  roots: ['<rootDir>/src'],
  testMatch: ['**/__tests__/**/*.test.js'],
  transform: {
    '^.+\\.js$': ['babel-jest', { presets: ['babel-preset-expo'] }],
  },
  moduleNameMapper: {
    '^react-native$': '<rootDir>/src/__tests__/mocks/react-native.js',
    '^@react-native-async-storage/async-storage$': '<rootDir>/src/__tests__/mocks/async-storage.js',
    '^expo-location$': '<rootDir>/src/__tests__/mocks/expo-location.js',
    '^expo-notifications$': '<rootDir>/src/__tests__/mocks/expo-notifications.js',
  },
  clearMocks: true,
};
