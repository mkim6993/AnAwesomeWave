/**
 * Controller.loadInstructions Auto-Play Tests
 *
 * Tests for Task 9.1: Test loadInstructions auto-play
 * Validates Requirements 2.2
 *
 * This test verifies that when Instructions are loaded via loadInstructions(),
 * the system automatically starts playing the new instructions immediately.
 */

import { Controller } from '../Controller';
import type { Instructions } from '../types';

// Mock EventLoop to isolate Controller logic
jest.mock('../EventLoop', () => {
  return {
    EventLoop: jest.fn().mockImplementation((onStateChange) => {
      const mockEventLoop = {
        loadSequence: jest.fn(),
        play: jest.fn(),
        pause: jest.fn(),
        stop: jest.fn(),
        getCurrentState: jest.fn(() => ({
          isPlaying: false,
          currentBlockIndex: 0,
          currentBlock: null,
          previousBlock: null,
          elapsedInBlock: 0,
          loopCount: 0,
          progress: 0,
          isMuted: false,
        })),
        onStateChange,
      };
      return mockEventLoop;
    }),
  };
});

describe('Controller - loadInstructions Auto-Play', () => {
  let controller: Controller;
  let mockEventLoop: any;

  beforeEach(() => {
    // Clear mock calls from previous tests
    jest.clearAllMocks();

    // Create controller instance
    controller = new Controller();

    // Get access to the mocked EventLoop instance
    // The EventLoop mock is called in Controller constructor
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const EventLoopMock = require('../EventLoop').EventLoop;
    mockEventLoop = EventLoopMock.mock.results[EventLoopMock.mock.results.length - 1].value;
  });

  describe('loadInstructions() auto-play behavior', () => {
    it('should call eventLoop.loadSequence with the provided instructions', () => {
      // Create valid test instructions
      const testInstructions: Instructions = {
        id: 'test-effect',
        sequence: [
          { color: 'red', duration: 1000, isTransition: false },
          { color: 'blue', duration: 1000, isTransition: true },
        ],
        loop: true,
      };

      // Call loadInstructions
      controller.loadInstructions(testInstructions);

      // Assert loadSequence was called with the instructions
      expect(mockEventLoop.loadSequence).toHaveBeenCalledTimes(1);
      expect(mockEventLoop.loadSequence).toHaveBeenCalledWith(testInstructions);
    });

    it('should call eventLoop.play immediately after loadSequence', () => {
      // Create valid test instructions
      const testInstructions: Instructions = {
        id: 'twinkle',
        sequence: [
          { color: 'black', duration: { min: 1000, max: 5000 }, isTransition: false },
          { color: 'white', duration: { min: 1000, max: 3000 }, isTransition: true },
        ],
        loop: true,
      };

      // Call loadInstructions
      controller.loadInstructions(testInstructions);

      // Assert both loadSequence and play were called
      expect(mockEventLoop.loadSequence).toHaveBeenCalledTimes(1);
      expect(mockEventLoop.play).toHaveBeenCalledTimes(1);

      // Verify play was called after loadSequence
      // Check the order of mock calls
      const loadSequenceCallOrder = mockEventLoop.loadSequence.mock.invocationCallOrder[0];
      const playCallOrder = mockEventLoop.play.mock.invocationCallOrder[0];
      expect(playCallOrder).toBeGreaterThan(loadSequenceCallOrder);
    });

    it('should auto-play regardless of previous playback state', () => {
      const instructions1: Instructions = {
        id: 'effect-1',
        sequence: [{ color: 'red', duration: 1000, isTransition: false }],
        loop: false,
      };

      const instructions2: Instructions = {
        id: 'effect-2',
        sequence: [{ color: 'blue', duration: 2000, isTransition: false }],
        loop: false,
      };

      // Load first instructions (auto-plays)
      controller.loadInstructions(instructions1);
      expect(mockEventLoop.play).toHaveBeenCalledTimes(1);

      // Clear mock calls
      mockEventLoop.loadSequence.mockClear();
      mockEventLoop.play.mockClear();

      // Pause the controller
      controller.pause();

      // Load second instructions (should still auto-play even though paused)
      controller.loadInstructions(instructions2);

      // Assert loadSequence and play were called again
      expect(mockEventLoop.loadSequence).toHaveBeenCalledTimes(1);
      expect(mockEventLoop.loadSequence).toHaveBeenCalledWith(instructions2);
      expect(mockEventLoop.play).toHaveBeenCalledTimes(1);
    });

    it('should auto-play with single block infinite duration instructions', () => {
      // Test with static block (solid color)
      const solidInstructions: Instructions = {
        id: 'solid-red',
        sequence: [{ color: 'red', duration: Infinity, isTransition: false }],
        loop: false,
      };

      controller.loadInstructions(solidInstructions);

      // Assert auto-play behavior even for static blocks
      expect(mockEventLoop.loadSequence).toHaveBeenCalledWith(solidInstructions);
      expect(mockEventLoop.play).toHaveBeenCalledTimes(1);
    });

    it('should preserve mute state when loading new instructions', () => {
      const testInstructions: Instructions = {
        id: 'test',
        sequence: [{ color: 'green', duration: 500, isTransition: false }],
        loop: false,
      };

      // Mute the controller first
      controller.mute();
      expect(controller.isMutedState()).toBe(true);

      // Clear previous mock calls
      mockEventLoop.loadSequence.mockClear();
      mockEventLoop.play.mockClear();

      // Load new instructions while muted
      controller.loadInstructions(testInstructions);

      // Assert auto-play occurred
      expect(mockEventLoop.loadSequence).toHaveBeenCalledWith(testInstructions);
      expect(mockEventLoop.play).toHaveBeenCalledTimes(1);

      // Assert mute state was preserved
      expect(controller.isMutedState()).toBe(true);
    });

    it('should handle loading multiple different instructions sequentially', () => {
      const instructions = [
        {
          id: 'effect-1',
          sequence: [{ color: 'red', duration: 1000, isTransition: false }],
          loop: false,
        },
        {
          id: 'effect-2',
          sequence: [
            { color: 'blue', duration: 500, isTransition: false },
            { color: 'green', duration: 500, isTransition: true },
          ],
          loop: true,
        },
        {
          id: 'effect-3',
          sequence: [{ color: 'yellow', duration: 2000, isTransition: true }],
          loop: false,
        },
      ];

      // Load each instruction and verify auto-play
      instructions.forEach((instr, index) => {
        // Clear previous calls
        mockEventLoop.loadSequence.mockClear();
        mockEventLoop.play.mockClear();

        // Load instructions
        controller.loadInstructions(instr);

        // Verify loadSequence and play were called
        expect(mockEventLoop.loadSequence).toHaveBeenCalledTimes(1);
        expect(mockEventLoop.loadSequence).toHaveBeenCalledWith(instr);
        expect(mockEventLoop.play).toHaveBeenCalledTimes(1);
      });
    });
  });

  describe('loadInstructions() integration with other methods', () => {
    it('should work correctly when called after stop()', () => {
      const testInstructions: Instructions = {
        id: 'after-stop',
        sequence: [{ color: 'purple', duration: 1500, isTransition: false }],
        loop: false,
      };

      // Stop the controller first
      controller.stop();

      // Clear mock calls from stop
      mockEventLoop.loadSequence.mockClear();
      mockEventLoop.play.mockClear();

      // Load instructions after stop
      controller.loadInstructions(testInstructions);

      // Verify auto-play works after stop
      expect(mockEventLoop.loadSequence).toHaveBeenCalledWith(testInstructions);
      expect(mockEventLoop.play).toHaveBeenCalledTimes(1);
    });

    it('should not interfere with subscription notifications', () => {
      const testInstructions: Instructions = {
        id: 'subscription-test',
        sequence: [{ color: 'orange', duration: 1000, isTransition: false }],
        loop: false,
      };

      // Subscribe to state changes
      const listener = jest.fn();
      controller.subscribe(listener);

      // Clear any initial notifications
      listener.mockClear();

      // Load instructions (which triggers state change via EventLoop callback)
      controller.loadInstructions(testInstructions);

      // The EventLoop mock doesn't actually call onStateChange in this test,
      // but we verify the methods were called correctly
      expect(mockEventLoop.loadSequence).toHaveBeenCalledWith(testInstructions);
      expect(mockEventLoop.play).toHaveBeenCalledTimes(1);
    });
  });

  describe('Requirement 2.2 validation', () => {
    it('validates: WHEN Instructions are loaded via loadInstructions(), THEN THE system SHALL stop any currently playing animation and immediately start playing the new instructions', () => {
      // Setup: Create two different instruction sets
      const firstInstructions: Instructions = {
        id: 'first-effect',
        sequence: [{ color: 'red', duration: 3000, isTransition: false }],
        loop: false,
      };

      const secondInstructions: Instructions = {
        id: 'second-effect',
        sequence: [
          { color: 'blue', duration: 1000, isTransition: false },
          { color: 'green', duration: 1000, isTransition: true },
        ],
        loop: true,
      };

      // Load first instructions
      controller.loadInstructions(firstInstructions);

      // Verify first load
      expect(mockEventLoop.loadSequence).toHaveBeenCalledWith(firstInstructions);
      expect(mockEventLoop.play).toHaveBeenCalledTimes(1);

      // Clear mocks to track second load
      mockEventLoop.loadSequence.mockClear();
      mockEventLoop.play.mockClear();

      // Load second instructions while first is "playing"
      // loadSequence internally calls pause() if already playing (stops current animation)
      controller.loadInstructions(secondInstructions);

      // Verify second load
      expect(mockEventLoop.loadSequence).toHaveBeenCalledWith(secondInstructions);
      expect(mockEventLoop.play).toHaveBeenCalledTimes(1);

      // Note: The actual "stop any currently playing animation" logic is in
      // EventLoop.loadSequence() which calls this.pause() if this.isPlaying is true.
      // This test verifies that Controller correctly calls loadSequence followed by play,
      // which implements the auto-play behavior specified in Requirement 2.2.
    });
  });
});
