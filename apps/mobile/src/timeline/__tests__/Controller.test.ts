/**
 * Controller State Subscription Tests
 *
 * Tests for Task 9.3: Test state subscription
 * Validates Requirements 11.2, 11.3
 *
 * This test suite verifies that:
 * - subscribe() returns an unsubscribe function
 * - Listeners are called when state changes (e.g., mute)
 * - Unsubscribe prevents further listener calls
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

describe('Controller - State Subscription', () => {
  describe('subscribe() method', () => {
    /**
     * Validates: Requirement 11.2
     * THE Controller SHALL provide a subscribe(listener) method that adds a listener
     * to the Set and returns an unsubscribe function
     */
    it('should return an unsubscribe function', () => {
      const controller = new Controller();
      const listener = jest.fn();

      const unsubscribe = controller.subscribe(listener);

      // Verify unsubscribe is a function
      expect(typeof unsubscribe).toBe('function');
    });

    /**
     * Validates: Requirement 11.2
     * Tests that the listener is added to the Set by verifying it gets called
     * when state changes
     */
    it('should add listener to subscription set', () => {
      const controller = new Controller();
      const listener = jest.fn();

      controller.subscribe(listener);

      // Trigger state change by muting
      controller.mute();

      // Listener should have been called
      expect(listener).toHaveBeenCalled();
    });

    /**
     * Validates: Requirement 11.2
     * Tests that multiple listeners can be subscribed and all are called
     */
    it('should support multiple subscribers', () => {
      const controller = new Controller();
      const listener1 = jest.fn();
      const listener2 = jest.fn();
      const listener3 = jest.fn();

      controller.subscribe(listener1);
      controller.subscribe(listener2);
      controller.subscribe(listener3);

      // Trigger state change
      controller.mute();

      // All listeners should have been called
      expect(listener1).toHaveBeenCalled();
      expect(listener2).toHaveBeenCalled();
      expect(listener3).toHaveBeenCalled();
    });
  });

  describe('state change notifications', () => {
    /**
     * Validates: Requirement 11.2
     * Tests that listener receives state containing isMuted: true when mute() is called
     */
    it('should call listener with state containing isMuted: true when muted', () => {
      const controller = new Controller();
      const listener = jest.fn();

      controller.subscribe(listener);

      // Trigger state change by muting
      controller.mute();

      // Verify listener was called
      expect(listener).toHaveBeenCalled();

      // Verify state contains isMuted: true
      const state = listener.mock.calls[0][0];
      expect(state.isMuted).toBe(true);
    });

    /**
     * Validates: Requirement 11.2
     * Tests that listener receives updated state with all properties
     */
    it('should pass complete TimelineState to listener', () => {
      const controller = new Controller();
      const listener = jest.fn();

      controller.subscribe(listener);
      controller.mute();

      const state = listener.mock.calls[0][0];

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

    /**
     * Tests that listener is called multiple times as state changes
     */
    it('should call listener on each state change', () => {
      const controller = new Controller();
      const listener = jest.fn();

      controller.subscribe(listener);

      // Multiple state changes
      controller.mute(); // 1st call
      controller.unmute(); // 2nd call
      controller.mute(); // 3rd call

      // Listener should have been called 3 times
      expect(listener).toHaveBeenCalledTimes(3);
    });
  });

  describe('unsubscribe functionality', () => {
    /**
     * Validates: Requirement 11.3
     * WHEN the unsubscribe function is called, THEN THE system SHALL remove
     * the listener from the Set
     */
    it('should stop calling listener after unsubscribe', () => {
      const controller = new Controller();
      const listener = jest.fn();

      const unsubscribe = controller.subscribe(listener);

      // First state change - listener should be called
      controller.mute();
      expect(listener).toHaveBeenCalledTimes(1);

      // Unsubscribe
      unsubscribe();

      // Second state change - listener should NOT be called
      controller.unmute();
      expect(listener).toHaveBeenCalledTimes(1); // Still 1, not 2
    });

    /**
     * Validates: Requirement 11.3
     * Tests that only the specific listener is removed when unsubscribed
     */
    it('should only remove the specific listener', () => {
      const controller = new Controller();
      const listener1 = jest.fn();
      const listener2 = jest.fn();

      const unsubscribe1 = controller.subscribe(listener1);
      controller.subscribe(listener2);

      // Unsubscribe first listener only
      unsubscribe1();

      // Trigger state change
      controller.mute();

      // listener1 should NOT be called
      expect(listener1).not.toHaveBeenCalled();

      // listener2 should still be called
      expect(listener2).toHaveBeenCalled();
    });

    /**
     * Tests that calling unsubscribe multiple times is safe
     */
    it('should be safe to call unsubscribe multiple times', () => {
      const controller = new Controller();
      const listener = jest.fn();

      const unsubscribe = controller.subscribe(listener);

      // Call unsubscribe multiple times
      unsubscribe();
      unsubscribe();
      unsubscribe();

      // Trigger state change
      controller.mute();

      // Listener should not be called
      expect(listener).not.toHaveBeenCalled();
    });

    /**
     * Tests edge case of unsubscribing during a state change notification
     */
    it('should handle unsubscribe called during notification', () => {
      const controller = new Controller();
      let unsubscribe: (() => void) | null = null;

      const listener = jest.fn(() => {
        // Unsubscribe self during callback
        if (unsubscribe) {
          unsubscribe();
        }
      });

      unsubscribe = controller.subscribe(listener);

      // First state change - listener should be called and unsubscribe self
      controller.mute();
      expect(listener).toHaveBeenCalledTimes(1);

      // Second state change - listener should NOT be called
      controller.unmute();
      expect(listener).toHaveBeenCalledTimes(1); // Still 1, not 2
    });
  });

  describe('integration with mute state', () => {
    /**
     * Complete integration test: subscribe, mute, verify state, unmute, unsubscribe, verify no calls
     * This matches the task description exactly
     */
    it('should notify listener on mute and stop after unsubscribe', () => {
      // Create controller and mock listener function
      const controller = new Controller();
      const listener = jest.fn();

      // Call subscribe, assert returns unsubscribe function
      const unsubscribe = controller.subscribe(listener);
      expect(typeof unsubscribe).toBe('function');

      // Trigger state change (e.g., mute), assert listener called with state containing isMuted: true
      controller.mute();
      expect(listener).toHaveBeenCalled();
      expect(listener).toHaveBeenCalledTimes(1);

      const stateAfterMute = listener.mock.calls[0][0];
      expect(stateAfterMute.isMuted).toBe(true);

      // Clear call history
      listener.mockClear();

      // Call unsubscribe, trigger another state change, assert listener NOT called again
      unsubscribe();
      controller.unmute();

      expect(listener).not.toHaveBeenCalled();
    });
  });
});
