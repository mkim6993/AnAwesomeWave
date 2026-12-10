// Mock React Native
jest.mock('react-native', () => {
  const React = require('react');
  return {
    StyleSheet: {
      create: (styles) => styles,
    },
    Platform: {
      OS: 'ios',
      select: (obj) => obj.ios || obj.default,
    },
    View: (props) => React.createElement('View', props),
  };
});

// Mock Reanimated
jest.mock('react-native-reanimated', () => {
  const React = require('react');
  const ReactNative = require('react-native');
  return {
    default: {
      View: ReactNative.View,
      call: () => {},
    },
    View: ReactNative.View,
    useSharedValue: jest.fn(),
    useAnimatedStyle: jest.fn(),
    withTiming: jest.fn((value) => value),
    Easing: {
      inOut: jest.fn((fn) => fn),
      ease: jest.fn(),
    },
  };
});

// Mock requestAnimationFrame and cancelAnimationFrame for EventLoop tests
global.requestAnimationFrame = (callback) => {
  return setTimeout(callback, 0);
};

global.cancelAnimationFrame = (id) => {
  clearTimeout(id);
};
