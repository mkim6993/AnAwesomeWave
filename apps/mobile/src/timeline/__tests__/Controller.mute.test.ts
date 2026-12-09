/**
 * Controller Mute Functionality Tests
 *
 * Tests for Task 3.3: Implement mute functionality
 * Validates Requirements 5.1, 5.2, 5.3, 5.4, 5.6, 5.7
 */

import { Controller } from '../Controller';

// Mock EventLoop to isolate Controller logic
jest.mock('../EventLoop', () => {
  return {
    EventLoop: jest.fn().mockImplementation((onStateChange) => {
      return {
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
          isMuted: false, // EventLoop doesn't know about mute
        })),
        onStateChange, // Store callback for testing
      };
    }),
  };
});

describe('Controller - Mute Functionality', () => {
  describe('mute() method', () => {
    it('should set isMuted to true', () => {
      const controller = new Controller();

      controller.mute();

      expect(controller.isMutedState()).toBe(true);
    });

    it('should notify listeners with isMuted: true', () => {
      const controller = new Controller();
      const listener = jest.fn();
      controller.subscribe(listener);

      controller.mute();

      expect(listener).toHaveBeenCalled();
      const state = listener.mock.calls[0][0];
      expect(state.isMuted).toBe(true);
    });
  });

  describe('unmute() method', () => {
    it('should set isMuted to false', () => {
      const controller = new Controller();

      // First mute
      controller.mute();
      expect(controller.isMutedState()).toBe(true);

      // Then unmute
      controller.unmute();
      expect(controller.isMutedState()).toBe(false);
    });

    it('should notify listeners with isMuted: false', () => {
      const controller = new Controller();
      const listener = jest.fn();

      controller.mute();
      listener.mockClear(); // Clear mute notification

      controller.subscribe(listener);
      controller.unmute();

      expect(listener).toHaveBeenCalled();
      const state = listener.mock.calls[0][0];
      expect(state.isMuted).toBe(false);
    });
  });

  describe('toggleMute() method', () => {
    it('should call mute() when not muted', () => {
      const controller = new Controller();
      const listener = jest.fn();
      controller.subscribe(listener);

      expect(controller.isMutedState()).toBe(false);

      controller.toggleMute();

      expect(controller.isMutedState()).toBe(true);
    });

    it('should call unmute() when muted', () => {
      const controller = new Controller();
      controller.mute();

      const listener = jest.fn();
      controller.subscribe(listener);

      expect(controller.isMutedState()).toBe(true);

      controller.toggleMute();

      expect(controller.isMutedState()).toBe(false);
    });

    it('should toggle multiple times correctly', () => {
      const controller = new Controller();

      expect(controller.isMutedState()).toBe(false);

      controller.toggleMute();
      expect(controller.isMutedState()).toBe(true);

      controller.toggleMute();
      expect(controller.isMutedState()).toBe(false);

      controller.toggleMute();
      expect(controller.isMutedState()).toBe(true);
    });
  });

  describe('isMutedState() method', () => {
    it('should return false initially', () => {
      const controller = new Controller();

      expect(controller.isMutedState()).toBe(false);
    });

    it('should return true after mute()', () => {
      const controller = new Controller();

      controller.mute();

      expect(controller.isMutedState()).toBe(true);
    });

    it('should return false after unmute()', () => {
      const controller = new Controller();

      controller.mute();
      controller.unmute();

      expect(controller.isMutedState()).toBe(false);
    });
  });

  describe('mute state in getCurrentState()', () => {
    it('should include isMuted in returned state', () => {
      const controller = new Controller();

      controller.mute();
      const state = controller.getCurrentState();

      expect(state.isMuted).toBe(true);
    });

    it('should merge isMuted with EventLoop state', () => {
      const controller = new Controller();

      const state = controller.getCurrentState();

      // Verify state includes all TimelineState properties
      expect(state).toHaveProperty('isPlaying');
      expect(state).toHaveProperty('currentBlockIndex');
      expect(state).toHaveProperty('currentBlock');
      expect(state).toHaveProperty('previousBlock');
      expect(state).toHaveProperty('elapsedInBlock');
      expect(state).toHaveProperty('loopCount');
      expect(state).toHaveProperty('progress');
      expect(state).toHaveProperty('isMuted');
    });
  });

  describe('mute persistence across loadInstructions', () => {
    it('should keep isMuted unchanged when loading new instructions', () => {
      const controller = new Controller();
      const mockInstructions = {
        id: 'test-effect',
        sequence: [
          { color: 'red', duration: 1000, isTransition: false },
        ],
        loop: false,
      };

      // Mute first
      controller.mute();
      expect(controller.isMutedState()).toBe(true);

      // Load new instructions
      controller.loadInstructions(mockInstructions);

      // Mute state should persist
      expect(controller.isMutedState()).toBe(true);
    });
  });

  describe('stop() clears mute state', () => {
    it('should set isMuted to false when stop() is called', () => {
      const controller = new Controller();

      // Mute first
      controller.mute();
      expect(controller.isMutedState()).toBe(true);

      // Stop
      controller.stop();

      // Mute should be cleared
      expect(controller.isMutedState()).toBe(false);
    });

    it('should notify listeners with isMuted: false after stop()', () => {
      const controller = new Controller();
      const listener = jest.fn();

      controller.mute();
      listener.mockClear(); // Clear mute notification

      controller.subscribe(listener);
      controller.stop();

      expect(listener).toHaveBeenCalled();
      const state = listener.mock.calls[0][0];
      expect(state.isMuted).toBe(false);
    });
  });
});
