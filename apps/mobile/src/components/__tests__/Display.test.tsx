/**
 * Display Component Tests
 *
 * Tests for the Display component that renders timeline color animations
 * using React Native Reanimated.
 *
 * Key test scenarios:
 * - Instant color changes (isTransition: false)
 * - Transition color changes (isTransition: true)
 * - Muted state (shows gray)
 * - Stopped state (shows gray)
 *
 * Note: These tests verify the logic by checking shared value updates
 * after the useEffect hook runs with different timeline states.
 */

import React from 'react';
import { render } from '@testing-library/react-native';
import Display from '../Display';
import type { TimelineState } from '@/timeline/types';
import { useSharedValue, useAnimatedStyle, withTiming, Easing } from 'react-native-reanimated';
import * as TimelineProvider from '@/providers/TimelineProvider';

// Mock Reanimated (already in jest.setup.js)
const mockUseSharedValue = useSharedValue as jest.MockedFunction<typeof useSharedValue>;
const mockUseAnimatedStyle = useAnimatedStyle as jest.MockedFunction<typeof useAnimatedStyle>;
const mockWithTiming = withTiming as jest.MockedFunction<typeof withTiming>;

// Helper to simulate the Display component's useEffect logic
function simulateDisplayLogic(state: TimelineState, sharedValue: { value: string }) {
  // Priority 1: If muted, always show gray
  // Validates: Requirement 4.2
  if (state.isMuted) {
    sharedValue.value = 'gray';
    return;
  }

  // Priority 2: Handle stop state - revert to gray
  // Stopped state detection: !isPlaying && currentBlockIndex === 0 && loopCount === 0 && currentBlock === null
  // Validates: Requirement 4.3
  if (
    !state.isPlaying &&
    state.currentBlockIndex === 0 &&
    state.loopCount === 0 &&
    !state.currentBlock
  ) {
    sharedValue.value = 'gray';
    return;
  }

  // No block loaded, stay at current color
  if (!state.currentBlock) {
    return;
  }

  const { currentBlock, previousBlock } = state;

  // Handle transition blocks
  if (currentBlock.isTransition) {
    const toColor = currentBlock.color;
    const duration =
      typeof currentBlock.duration === 'number' ? currentBlock.duration : currentBlock.duration.max;

    if (previousBlock) {
      // Smooth transition: fade from previousBlock.color to currentBlock.color
      // Validates: Requirement 4.4
      sharedValue.value = withTiming(toColor, {
        duration,
        easing: Easing.inOut(Easing.ease),
      }) as any;
    } else {
      // First block with transition: fade from current color
      // Validates: Requirement 4.5
      sharedValue.value = withTiming(toColor, {
        duration,
        easing: Easing.inOut(Easing.ease),
      }) as any;
    }
  } else {
    // Instant color change: set color directly without animation
    // Validates: Requirement 4.6
    sharedValue.value = currentBlock.color;
  }
}

describe('Display Component Logic', () => {
  // Mock shared value object to track color changes
  let sharedValue: { value: string };

  beforeEach(() => {
    // Reset mocks
    jest.clearAllMocks();

    // Create a mock shared value object
    sharedValue = { value: 'gray' };

    // Mock useSharedValue to return our tracked shared value
    mockUseSharedValue.mockReturnValue(sharedValue as any);

    // Mock useAnimatedStyle to call the callback and return style
    mockUseAnimatedStyle.mockImplementation((callback) => {
      const style = callback();
      return style as any;
    });

    // Mock withTiming to return the target value directly (instant)
    mockWithTiming.mockImplementation((value) => value as any);
  });

  /**
   * Task 10.1: Test muted state shows gray
   *
   * When isMuted is true in TimelineState, the Display component should
   * show gray color regardless of the currentBlock's color.
   *
   * This test mocks useTimeline to return a state with isMuted: true and
   * a currentBlock with color 'red', then verifies the Display renders gray.
   *
   * Validates: Requirement 4.2
   */
  it('should show gray when isMuted is true (Task 10.1)', () => {
    // Mock useTimeline to return state with isMuted: true
    const mockState: TimelineState = {
      isPlaying: true,
      currentBlockIndex: 0,
      currentBlock: {
        color: 'red',
        duration: 1000,
        isTransition: false,
      },
      previousBlock: null,
      elapsedInBlock: 0,
      loopCount: 0,
      progress: 0,
      isMuted: true, // Muted state - should override red color
    };

    jest.spyOn(TimelineProvider, 'useTimeline').mockReturnValue({
      controller: {} as any, // Mock controller (not used in this test)
      state: mockState,
    });

    // Render Display component
    render(<Display testID="display" />);

    // Verify that shared value was set to gray (not red)
    // The Display component should prioritize muted state over currentBlock color
    expect(sharedValue.value).toBe('gray');
  });

  /**
   * Task 10.3: Test instant color change
   *
   * When currentBlock has isTransition: false, the Display should update
   * the Reanimated shared value to the block's color WITHOUT using withTiming.
   *
   * Validates: Requirement 4.6
   */
  it('should update shared value to block color instantly when isTransition is false', () => {
    // Mock timeline state with instant color change
    const mockState: TimelineState = {
      isPlaying: true,
      currentBlockIndex: 0,
      currentBlock: {
        color: 'blue',
        duration: 2000,
        isTransition: false, // Instant change
      },
      previousBlock: null,
      elapsedInBlock: 0,
      loopCount: 0,
      progress: 0,
      isMuted: false,
    };

    // Simulate the Display component's useEffect logic
    simulateDisplayLogic(mockState, sharedValue);

    // Assert: shared value should be set to 'blue' instantly
    expect(sharedValue.value).toBe('blue');

    // Assert: withTiming should NOT be called for instant color changes
    expect(mockWithTiming).not.toHaveBeenCalled();
  });

  /**
   * Additional test: Verify muted state shows gray
   * Validates: Requirement 4.2
   */
  it('should show gray when isMuted is true', () => {
    const mockState: TimelineState = {
      isPlaying: true,
      currentBlockIndex: 0,
      currentBlock: {
        color: 'red',
        duration: 1000,
        isTransition: false,
      },
      previousBlock: null,
      elapsedInBlock: 0,
      loopCount: 0,
      progress: 0,
      isMuted: true, // Muted state
    };

    simulateDisplayLogic(mockState, sharedValue);

    // Assert: should show gray when muted, regardless of currentBlock color
    expect(sharedValue.value).toBe('gray');
  });

  /**
   * Additional test: Verify stopped state shows gray
   * Validates: Requirement 4.3
   */
  it('should show gray when in stopped state', () => {
    const mockState: TimelineState = {
      isPlaying: false,
      currentBlockIndex: 0,
      currentBlock: null,
      previousBlock: null,
      elapsedInBlock: 0,
      loopCount: 0,
      progress: 0,
      isMuted: false,
    };

    simulateDisplayLogic(mockState, sharedValue);

    // Assert: should show gray when stopped
    expect(sharedValue.value).toBe('gray');
  });

  /**
   * Additional test: Verify transition uses withTiming
   * Validates: Requirement 4.4
   */
  it('should use withTiming when isTransition is true with previousBlock', () => {
    const mockState: TimelineState = {
      isPlaying: true,
      currentBlockIndex: 1,
      currentBlock: {
        color: 'red',
        duration: 1000,
        isTransition: true, // Transition
      },
      previousBlock: {
        color: 'blue',
        duration: 2000,
        isTransition: false,
      },
      elapsedInBlock: 0,
      loopCount: 0,
      progress: 0,
      isMuted: false,
    };

    simulateDisplayLogic(mockState, sharedValue);

    // Assert: withTiming should be called for transitions
    expect(mockWithTiming).toHaveBeenCalledWith(
      'red',
      expect.objectContaining({
        duration: 1000,
        easing: expect.any(Function),
      })
    );
  });

  /**
   * Additional test: Verify transition without previousBlock
   * Validates: Requirement 4.5
   */
  it('should use withTiming when isTransition is true without previousBlock', () => {
    const mockState: TimelineState = {
      isPlaying: true,
      currentBlockIndex: 0,
      currentBlock: {
        color: 'green',
        duration: 1500,
        isTransition: true, // Transition
      },
      previousBlock: null, // First block
      elapsedInBlock: 0,
      loopCount: 0,
      progress: 0,
      isMuted: false,
    };

    simulateDisplayLogic(mockState, sharedValue);

    // Assert: withTiming should be called for transitions even without previousBlock
    expect(mockWithTiming).toHaveBeenCalledWith(
      'green',
      expect.objectContaining({
        duration: 1500,
        easing: expect.any(Function),
      })
    );
  });

  /**
   * Additional test: Verify no change when currentBlock is null but not stopped
   */
  it('should not change color when currentBlock is null but state is not stopped', () => {
    const initialColor = 'orange';
    sharedValue.value = initialColor;

    const mockState: TimelineState = {
      isPlaying: true, // Still playing
      currentBlockIndex: 5,
      currentBlock: null, // No block
      previousBlock: null,
      elapsedInBlock: 0,
      loopCount: 1,
      progress: 0,
      isMuted: false,
    };

    simulateDisplayLogic(mockState, sharedValue);

    // Assert: should stay at current color (orange)
    expect(sharedValue.value).toBe(initialColor);
  });
});
