import { type ReactNode, useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { useTimeline } from '@/providers/TimelineProvider';

interface DisplayProps {
  children?: ReactNode;
  testID?: string;
}

export default function Display({ children, testID }: DisplayProps) {
  // Get timeline state from context
  // Validates: Requirement 4.1
  const { state } = useTimeline();

  // Create shared value for color (runs on UI thread)
  // Initialize to gray (default stopped state)
  // Validates: Requirement 4.7
  const colorValue = useSharedValue('gray');

  // React to timeline state changes and update color
  // Validates: Requirements 4.2, 4.3, 4.4, 4.5, 4.6, 4.9
  useEffect(() => {
    // Priority 1: If muted, always show gray
    // Validates: Requirement 4.2
    if (state.isMuted) {
      colorValue.value = 'gray';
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
      colorValue.value = 'gray';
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
        typeof currentBlock.duration === 'number'
          ? currentBlock.duration
          : currentBlock.duration.max;

      if (previousBlock) {
        // Smooth transition: fade from previousBlock.color to currentBlock.color
        // Validates: Requirement 4.4
        colorValue.value = withTiming(toColor, {
          duration,
          easing: Easing.inOut(Easing.ease),
        });
      } else {
        // First block with transition: fade from current color
        // Validates: Requirement 4.5
        colorValue.value = withTiming(toColor, {
          duration,
          easing: Easing.inOut(Easing.ease),
        });
      }
    } else {
      // Instant color change: set color directly without animation
      // Validates: Requirement 4.6
      colorValue.value = currentBlock.color;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    state.currentBlockIndex,
    state.currentBlock,
    state.isPlaying,
    state.isMuted,
    state.loopCount,
  ]);

  // Create animated style that uses the shared value
  // Validates: Requirement 4.7
  const animatedStyle = useAnimatedStyle(() => ({
    backgroundColor: colorValue.value,
  }));

  // Render full-screen backdrop with animated color
  // Validates: Requirement 4.8
  return (
    <Animated.View style={[styles.backdrop, animatedStyle]} testID={testID}>
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
