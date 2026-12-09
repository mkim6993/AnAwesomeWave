/**
 * EventLoop Unit Tests
 *
 * Tests for EventLoop RAF-based timeline execution
 * Validates Requirements 2.3, 3.4
 * 
 * NOTE: Jest and testing infrastructure needs to be set up before these tests can run.
 * This test file implements the test logic for Task 8.4 as specified in the tasks document.
 * 
 * To run these tests, first install and configure Jest:
 * 1. Install dependencies: npx expo install jest jest-expo @testing-library/react-native
 * 2. Add test script to package.json: "test": "jest"
 * 3. Create jest.config.js with expo-jest preset
 * 4. Run tests: npm test
 */

import { EventLoop } from '../EventLoop';
import type { Instructions, TimelineState } from '../types';

// Type augmentation for test helpers
declare const global: typeof globalThis & {
  advanceMockTime?: (ms: number) => void;
};

describe('EventLoop', () => {
  let eventLoop: EventLoop;
  let stateChanges: TimelineState[];
  let onStateChange: jest.Mock;

  beforeEach(() => {
    // Mock requestAnimationFrame and cancelAnimationFrame
    global.requestAnimationFrame = jest.fn((cb) => {
      return setTimeout(cb, 0) as unknown as number;
    });
    global.cancelAnimationFrame = jest.fn((id) => {
      clearTimeout(id);
    });

    // Setup fake timers for deterministic testing
    jest.useFakeTimers();

    // Mock performance.now()
    let mockNow = 0;
    jest.spyOn(performance, 'now').mockImplementation(() => mockNow);
    
    // Helper to advance mock time
    (global as any).advanceMockTime = (ms: number) => {
      mockNow += ms;
    };

    // Track state changes
    stateChanges = [];
    onStateChange = jest.fn((state: TimelineState) => {
      stateChanges.push(state);
    });

    // Create EventLoop instance
    eventLoop = new EventLoop(onStateChange);
  });

  afterEach(() => {
    jest.clearAllTimers();
    jest.restoreAllMocks();
    delete (global as any).requestAnimationFrame;
    delete (global as any).cancelAnimationFrame;
  });

  describe('Task 8.1: Test block advancement timing', () => {
    it('should stay on first block at 999ms, advance at 1000ms for 1000ms duration block', () => {
      // Load instructions with single 1000ms block followed by a second block
      const instructions: Instructions = {
        id: 'timing-test',
        sequence: [
          { color: 'red', duration: 1000, isTransition: false },
          { color: 'blue', duration: 1000, isTransition: false },
        ],
        loop: false,
      };

      eventLoop.loadSequence(instructions);
      eventLoop.play();

      // Clear initial state changes from loadSequence and play
      stateChanges = [];

      // Advance time by 999ms (should still be on block 0)
      (global as any).advanceMockTime(999);
      jest.advanceTimersByTime(16); // Trigger RAF tick

      // Should still be on block 0 (first block)
      let state = eventLoop.getCurrentState();
      expect(state.currentBlockIndex).toBe(0);
      expect(state.elapsedInBlock).toBeLessThan(1000);
      expect(state.currentBlock?.color).toBe('red');

      // Advance by 1ms more (total 1000ms)
      (global as any).advanceMockTime(1);
      jest.advanceTimersByTime(16); // Trigger RAF tick

      // Should have moved to block 1 (second block)
      state = eventLoop.getCurrentState();
      expect(state.currentBlockIndex).toBe(1);
      expect(state.elapsedInBlock).toBe(0); // Reset for new block
      expect(state.currentBlock?.color).toBe('blue');
    });

    it('should pause at end of sequence when loop is false', () => {
      // Load instructions with two 1000ms blocks, no loop
      const instructions: Instructions = {
        id: 'timing-test-no-loop',
        sequence: [
          { color: 'red', duration: 1000, isTransition: false },
          { color: 'blue', duration: 1000, isTransition: false },
        ],
        loop: false,
      };

      eventLoop.loadSequence(instructions);
      eventLoop.play();

      // Advance through first block (1000ms)
      (global as any).advanceMockTime(1000);
      jest.advanceTimersByTime(16);

      // Should be on block 1
      expect(eventLoop.getCurrentState().currentBlockIndex).toBe(1);
      expect(eventLoop.getCurrentState().isPlaying).toBe(true);

      // Advance through second block (another 1000ms)
      (global as any).advanceMockTime(1000);
      jest.advanceTimersByTime(16);

      // Should be paused (end of sequence, loop=false)
      const finalState = eventLoop.getCurrentState();
      expect(finalState.isPlaying).toBe(false);
      expect(finalState.currentBlockIndex).toBe(2); // Past last block
    });

    it('should track elapsed time accurately within block', () => {
      const instructions: Instructions = {
        id: 'elapsed-test',
        sequence: [
          { color: 'green', duration: 2000, isTransition: false },
        ],
        loop: false,
      };

      eventLoop.loadSequence(instructions);
      eventLoop.play();

      // Check elapsed at various timestamps
      (global as any).advanceMockTime(0);
      jest.advanceTimersByTime(16);
      expect(eventLoop.getCurrentState().elapsedInBlock).toBeCloseTo(0, 0);

      (global as any).advanceMockTime(500);
      jest.advanceTimersByTime(16);
      expect(eventLoop.getCurrentState().elapsedInBlock).toBeCloseTo(500, 0);

      (global as any).advanceMockTime(1000);
      jest.advanceTimersByTime(16);
      expect(eventLoop.getCurrentState().elapsedInBlock).toBeCloseTo(1500, 0);

      (global as any).advanceMockTime(499);
      jest.advanceTimersByTime(16);
      expect(eventLoop.getCurrentState().elapsedInBlock).toBeCloseTo(1999, 0);
    });

    it('should calculate progress correctly (0.0 to 1.0)', () => {
      const instructions: Instructions = {
        id: 'progress-test',
        sequence: [
          { color: 'yellow', duration: 1000, isTransition: false },
        ],
        loop: false,
      };

      eventLoop.loadSequence(instructions);
      eventLoop.play();

      // At start: progress should be 0
      jest.advanceTimersByTime(16);
      expect(eventLoop.getCurrentState().progress).toBeCloseTo(0, 2);

      // At 50%: progress should be ~0.5
      (global as any).advanceMockTime(500);
      jest.advanceTimersByTime(16);
      expect(eventLoop.getCurrentState().progress).toBeCloseTo(0.5, 2);

      // At 99%: progress should be ~0.99
      (global as any).advanceMockTime(490);
      jest.advanceTimersByTime(16);
      expect(eventLoop.getCurrentState().progress).toBeCloseTo(0.99, 2);
    });
  });

  describe('Task 8.3: Test loop count tracking', () => {
    /**
     * Test: Loop count tracking with finite loops
     *
     * Task 8.3: Test loop count tracking
     * - Load sequence with 2 blocks (500ms each), loop: 3
     * - Play and advance through 6 blocks total (3 loops × 2 blocks)
     * - Assert loopCount === 2 when paused (0-indexed)
     * - Assert isPlaying === false after completion
     *
     * Validates: Requirements 2.5, 3.6
     */
    it('should track loop count correctly when looping 3 times', () => {
      // Create instructions with 2 blocks (500ms each), loop 3 times
      const instructions: Instructions = {
        id: 'test-loop',
        sequence: [
          { color: 'red', duration: 500, isTransition: false },
          { color: 'blue', duration: 500, isTransition: false },
        ],
        loop: 3,
      };

      // Load the sequence
      eventLoop.loadSequence(instructions);
      
      // Start playing
      eventLoop.play();

      // Clear initial state changes from loadSequence and play
      stateChanges = [];

      // Loop 1, Block 1 (index 0) - red, 500ms
      (global as any).advanceMockTime(500);
      jest.advanceTimersByTime(16);
      
      let state = eventLoop.getCurrentState();
      expect(state.currentBlockIndex).toBe(1); // Moved to block 1
      expect(state.loopCount).toBe(0); // Still in first loop

      // Loop 1, Block 2 (index 1) - blue, 500ms
      (global as any).advanceMockTime(500);
      jest.advanceTimersByTime(16);
      
      state = eventLoop.getCurrentState();
      expect(state.currentBlockIndex).toBe(0); // Looped back to block 0
      expect(state.loopCount).toBe(1); // Completed first loop

      // Loop 2, Block 1 (index 0) - red, 500ms
      (global as any).advanceMockTime(500);
      jest.advanceTimersByTime(16);
      
      state = eventLoop.getCurrentState();
      expect(state.currentBlockIndex).toBe(1); // Moved to block 1
      expect(state.loopCount).toBe(1); // Still in second loop

      // Loop 2, Block 2 (index 1) - blue, 500ms
      (global as any).advanceMockTime(500);
      jest.advanceTimersByTime(16);
      
      state = eventLoop.getCurrentState();
      expect(state.currentBlockIndex).toBe(0); // Looped back to block 0
      expect(state.loopCount).toBe(2); // Completed second loop

      // Loop 3, Block 1 (index 0) - red, 500ms
      (global as any).advanceMockTime(500);
      jest.advanceTimersByTime(16);
      
      state = eventLoop.getCurrentState();
      expect(state.currentBlockIndex).toBe(1); // Moved to block 1
      expect(state.loopCount).toBe(2); // Still in third loop

      // Loop 3, Block 2 (index 1) - blue, 500ms (final block)
      (global as any).advanceMockTime(500);
      jest.advanceTimersByTime(16);

      // Get the final state
      const finalState = eventLoop.getCurrentState();

      // Assert loopCount === 2 (0-indexed: 0 for first loop, 1 for second, 2 for third)
      expect(finalState.loopCount).toBe(2);

      // Assert isPlaying === false (should have paused after completing all loops)
      expect(finalState.isPlaying).toBe(false);
    });

    /**
     * Test: Loop count increments on each restart
     *
     * Additional test to verify loopCount increments properly with smaller blocks
     * Validates: Requirement 3.6
     */
    it('should increment loopCount each time the sequence restarts', () => {
      // Create instructions with 1 block (100ms), loop 3 times
      const instructions: Instructions = {
        id: 'test-loop-increment',
        sequence: [{ color: 'green', duration: 100, isTransition: false }],
        loop: 3,
      };

      eventLoop.loadSequence(instructions);
      eventLoop.play();

      // Advance through first loop (loopCount should be 0, then increment to 1)
      (global as any).advanceMockTime(100);
      jest.advanceTimersByTime(16);

      let state = eventLoop.getCurrentState();
      expect(state.loopCount).toBe(1); // First loop complete, now in second loop
      expect(state.isPlaying).toBe(true);

      // Advance through second loop (loopCount should increment to 2)
      (global as any).advanceMockTime(100);
      jest.advanceTimersByTime(16);

      state = eventLoop.getCurrentState();
      expect(state.loopCount).toBe(2); // Second loop complete, now in third loop
      expect(state.isPlaying).toBe(true);

      // Advance through third loop (should pause after completion)
      (global as any).advanceMockTime(100);
      jest.advanceTimersByTime(16);

      state = eventLoop.getCurrentState();
      expect(state.loopCount).toBe(2); // Third loop complete, paused
      expect(state.isPlaying).toBe(false); // Should have paused
    });
  });

  describe('Task 8.4: Test infinite loop', () => {
    it('should loop infinitely until stopped', () => {
      // Load sequence with loop: true
      const instructions: Instructions = {
        id: 'infinite-loop-test',
        sequence: [
          { color: 'red', duration: 100, isTransition: false },
          { color: 'blue', duration: 100, isTransition: false },
        ],
        loop: true,
      };

      eventLoop.loadSequence(instructions);
      eventLoop.play();

      // Clear initial state changes from loadSequence and play
      stateChanges = [];

      // Advance through 10 complete iterations
      // Each iteration: 2 blocks × 100ms = 200ms
      // We need to simulate RAF ticks that advance time through each block
      for (let iteration = 0; iteration < 10; iteration++) {
        // Block 1: red, 100ms
        // Advance time to complete this block
        (global as any).advanceMockTime(100);
        jest.advanceTimersByTime(0); // Trigger pending timers/RAF
        
        // Block 2: blue, 100ms
        // Advance time to complete this block and loop back
        (global as any).advanceMockTime(100);
        jest.advanceTimersByTime(0); // Trigger pending timers/RAF

        // After completing the sequence, loopCount should increment
        const state = eventLoop.getCurrentState();
        
        // Verify still playing
        expect(state.isPlaying).toBe(true);
        
        // Verify loop count incremented
        // Note: loopCount increments when the sequence completes and restarts
        expect(state.loopCount).toBe(iteration + 1);
      }

      // After 10 complete iterations
      const finalState = eventLoop.getCurrentState();
      
      // Assert isPlaying still true (infinite loop continues)
      expect(finalState.isPlaying).toBe(true);
      
      // Assert loopCount === 10
      expect(finalState.loopCount).toBe(10);

      // Call stop()
      eventLoop.stop();

      // Assert isPlaying === false after stop
      const stoppedState = eventLoop.getCurrentState();
      expect(stoppedState.isPlaying).toBe(false);
      expect(stoppedState.currentBlockIndex).toBe(0);
      expect(stoppedState.loopCount).toBe(0);
      expect(stoppedState.currentBlock).toBe(null);
    });

    it('should continue looping beyond 10 iterations', () => {
      const instructions: Instructions = {
        id: 'extended-infinite-loop',
        sequence: [
          { color: 'green', duration: 50, isTransition: false },
        ],
        loop: true,
      };

      eventLoop.loadSequence(instructions);
      eventLoop.play();

      // Advance through 20 iterations to verify truly infinite
      for (let i = 0; i < 20; i++) {
        (global as any).advanceMockTime(50);
        jest.advanceTimersByTime(16);
      }

      const state = eventLoop.getCurrentState();
      expect(state.isPlaying).toBe(true);
      expect(state.loopCount).toBe(20);
    });

    it('should re-resolve random durations on each loop iteration', () => {
      // Mock Math.random to return predictable sequence
      const randomValues = [0.5, 0.8, 0.2, 0.9];
      let callCount = 0;
      jest.spyOn(Math, 'random').mockImplementation(() => {
        return randomValues[callCount++ % randomValues.length];
      });

      const instructions: Instructions = {
        id: 'random-duration-loop',
        sequence: [
          { 
            color: 'yellow', 
            duration: { min: 100, max: 200 }, // Range of 100ms, random will resolve
            isTransition: false 
          },
        ],
        loop: true,
      };

      eventLoop.loadSequence(instructions);
      
      // First resolution: 0.5 → (0.5 * 101) + 100 = 150
      let state = eventLoop.getCurrentState();
      expect(state.currentBlock?.duration).toBe(150);

      eventLoop.play();

      // Complete first iteration
      (global as any).advanceMockTime(150);
      jest.advanceTimersByTime(16);

      // Second iteration should re-resolve: 0.8 → (0.8 * 101) + 100 = 180
      state = eventLoop.getCurrentState();
      expect(state.loopCount).toBe(1);
      expect(state.currentBlock?.duration).toBe(180);

      // Complete second iteration
      (global as any).advanceMockTime(180);
      jest.advanceTimersByTime(16);

      // Third iteration: 0.2 → (0.2 * 101) + 100 = 120
      state = eventLoop.getCurrentState();
      expect(state.loopCount).toBe(2);
      expect(state.currentBlock?.duration).toBe(120);
    });
  });

  describe('Task 8.5: Test static block optimization', () => {
    /**
     * Test: Static blocks should not use RAF
     *
     * Task 8.5: Test static block optimization
     * - Mock requestAnimationFrame to track calls
     * - Load single block with duration Infinity, isTransition false, loop false
     * - Play and verify requestAnimationFrame was NOT called
     * - Verify state emitted once with correct currentBlock
     *
     * Validates: Requirements 6.1, 6.2
     */
    it('should not call requestAnimationFrame for static blocks', () => {
      // Track RAF calls
      const rafMock = jest.fn((cb) => {
        return setTimeout(cb, 0) as unknown as number;
      });
      global.requestAnimationFrame = rafMock;

      // Reset RAF call count
      rafMock.mockClear();

      // Load instructions with single static block
      // Static block: duration Infinity, isTransition false, loop false
      const instructions: Instructions = {
        id: 'static-block-test',
        sequence: [
          { color: '#FF0000', duration: Infinity, isTransition: false },
        ],
        loop: false,
      };

      eventLoop.loadSequence(instructions);
      
      // Clear state changes from loadSequence
      stateChanges = [];

      // Play the sequence
      eventLoop.play();

      // Flush any pending timers
      jest.advanceTimersByTime(100);

      // Assert requestAnimationFrame was NOT called
      // Static blocks (Infinity duration, no transition, no loop) should not schedule RAF
      expect(rafMock).not.toHaveBeenCalled();

      // Verify state was emitted once with correct currentBlock
      expect(stateChanges.length).toBeGreaterThanOrEqual(1);
      
      const state = eventLoop.getCurrentState();
      expect(state.currentBlock).not.toBe(null);
      expect(state.currentBlock?.color).toBe('#FF0000');
      expect(state.currentBlock?.duration).toBe(Infinity);
      expect(state.currentBlock?.isTransition).toBe(false);
      expect(state.isPlaying).toBe(true);
      expect(state.currentBlockIndex).toBe(0);
    });

    it('should emit state once for static blocks', () => {
      // Load static block
      const instructions: Instructions = {
        id: 'static-state-test',
        sequence: [
          { color: '#00FF00', duration: Infinity, isTransition: false },
        ],
        loop: false,
      };

      eventLoop.loadSequence(instructions);
      
      // Clear state changes from loadSequence
      stateChanges = [];

      // Play the sequence
      eventLoop.play();

      // Advance time (should not trigger additional state changes for static blocks)
      jest.advanceTimersByTime(1000);

      // Verify state emitted once (from play())
      // Static blocks should emit state once and not continue polling
      expect(stateChanges.length).toBe(1);
      
      const emittedState = stateChanges[0];
      expect(emittedState.currentBlock?.color).toBe('#00FF00');
      expect(emittedState.currentBlock?.duration).toBe(Infinity);
      expect(emittedState.isPlaying).toBe(true);
    });

    it('should use RAF for non-static blocks (finite duration)', () => {
      // Track RAF calls
      const rafMock = jest.fn((cb) => {
        return setTimeout(cb, 0) as unknown as number;
      });
      global.requestAnimationFrame = rafMock;

      // Reset RAF call count
      rafMock.mockClear();

      // Load instructions with finite-duration block (not static)
      const instructions: Instructions = {
        id: 'non-static-block-test',
        sequence: [
          { color: '#0000FF', duration: 1000, isTransition: false },
        ],
        loop: false,
      };

      eventLoop.loadSequence(instructions);
      eventLoop.play();

      // Flush any pending timers to trigger RAF
      jest.advanceTimersByTime(16);

      // Assert requestAnimationFrame WAS called for finite-duration blocks
      expect(rafMock).toHaveBeenCalled();
      expect(rafMock.mock.calls.length).toBeGreaterThan(0);
    });

    it('should use RAF for transition blocks even with Infinity duration', () => {
      // Track RAF calls
      const rafMock = jest.fn((cb) => {
        return setTimeout(cb, 0) as unknown as number;
      });
      global.requestAnimationFrame = rafMock;

      // Reset RAF call count
      rafMock.mockClear();

      // Load instructions with transition block (isTransition: true)
      const instructions: Instructions = {
        id: 'transition-block-test',
        sequence: [
          { color: '#FF00FF', duration: Infinity, isTransition: true },
        ],
        loop: false,
      };

      eventLoop.loadSequence(instructions);
      eventLoop.play();

      // Flush any pending timers to trigger RAF
      jest.advanceTimersByTime(16);

      // Assert requestAnimationFrame WAS called for transition blocks
      // Even with Infinity duration, transitions need RAF for interpolation
      expect(rafMock).toHaveBeenCalled();
      expect(rafMock.mock.calls.length).toBeGreaterThan(0);
    });

    it('should use RAF when loop is true even with static-like blocks', () => {
      // Track RAF calls
      const rafMock = jest.fn((cb) => {
        return setTimeout(cb, 0) as unknown as number;
      });
      global.requestAnimationFrame = rafMock;

      // Reset RAF call count
      rafMock.mockClear();

      // Load instructions with static-like block but loop: true
      const instructions: Instructions = {
        id: 'looping-static-test',
        sequence: [
          { color: '#FFFF00', duration: Infinity, isTransition: false },
        ],
        loop: true,
      };

      eventLoop.loadSequence(instructions);
      eventLoop.play();

      // Flush any pending timers to trigger RAF
      jest.advanceTimersByTime(16);

      // Assert requestAnimationFrame WAS called
      // Even though the block is static-like, loop: true means the sequence may restart
      expect(rafMock).toHaveBeenCalled();
      expect(rafMock.mock.calls.length).toBeGreaterThan(0);
    });
  });
});
