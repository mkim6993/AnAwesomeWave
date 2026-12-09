/**
 * Controller - Lifecycle manager for the Timeline Animation System
 *
 * Responsibilities:
 * - Create and manage EventLoop instance
 * - Load instructions with auto-play behavior
 * - Provide playback control methods (play, pause, stop)
 * - Implement user mute functionality
 * - Merge mute state with EventLoop state
 * - Manage state subscriptions for React components
 */

import { EventLoop } from './EventLoop';
import type { Instructions, TimelineState, StateListener } from './types';

/**
 * Controller manages the EventLoop lifecycle, mute state, and state subscriptions.
 * It provides the public API for React components to control timeline playback.
 */
export class Controller {
  // EventLoop instance for timeline execution
  private eventLoop: EventLoop;

  // Set of state listeners (React components)
  private stateListeners: Set<StateListener> = new Set();

  // User mute state (shows gray while timeline continues)
  private isMuted: boolean = false;

  /**
   * Creates a new Controller instance
   *
   * Initializes the EventLoop with a callback that:
   * - Calls getStateWithMute() to merge mute state with EventLoop state
   * - Calls notifyListeners() to propagate state changes to React components
   *
   * Validates: Requirements 11.1, 11.4
   */
  constructor() {
    // Create EventLoop with callback that merges mute state and notifies listeners
    this.eventLoop = new EventLoop((state) => {
      this.notifyListeners(this.getStateWithMute());
    });
  }

  /**
   * Load instructions and immediately start playing
   *
   * This method:
   * - Calls eventLoop.loadSequence(instructions) to load the new sequence
   * - Immediately calls play() to start playback (auto-play behavior)
   * - Does NOT clear isMuted state (user preference persists across instruction loads)
   *
   * This implements the "live event catch-up" behavior where:
   * - If the user is muted, the timeline advances but display stays gray
   * - When user unmutes, they see the current effect immediately
   *
   * Validates: Requirements 2.2, 5.5
   *
   * @param instructions - The instructions to load and play
   */
  loadInstructions(instructions: Instructions): void {
    // Load the sequence (stops current animation if playing)
    this.eventLoop.loadSequence(instructions);

    // Immediately start playing (auto-play behavior)
    this.play();
  }

  /**
   * Start playing the loaded sequence
   *
   * Delegates to eventLoop.play().
   * EventLoop will emit state change, which triggers notifyListeners via constructor callback.
   */
  play(): void {
    this.eventLoop.play();
  }

  /**
   * Pause the EventLoop
   *
   * Delegates to eventLoop.pause().
   * EventLoop will emit state change, which triggers notifyListeners via constructor callback.
   */
  pause(): void {
    this.eventLoop.pause();
  }

  /**
   * Stop the EventLoop and clear mute state
   *
   * This method:
   * - Calls eventLoop.stop() to clear all timeline state
   * - Sets isMuted to false (stop clears user preferences)
   * - Notifies listeners with updated state
   *
   * After stop(), the display shows gray (stopped state) and mute state is cleared.
   *
   * Validates: Requirements 5.8
   */
  stop(): void {
    // Stop the EventLoop
    this.eventLoop.stop();

    // Clear mute state
    this.isMuted = false;

    // Notify listeners with updated state (includes isMuted: false)
    this.notifyListeners(this.getStateWithMute());
  }

  /**
   * Mute the display (show gray while timeline continues)
   *
   * This method:
   * - Sets isMuted to true
   * - Notifies listeners with updated state (includes isMuted: true)
   *
   * When muted:
   * - EventLoop continues running (block advancement, loop counting)
   * - Display component shows gray color (ignores currentBlock.color)
   * - User can unmute to "catch up" to current timeline state
   *
   * Validates: Requirements 5.1, 5.2
   */
  mute(): void {
    this.isMuted = true;
    this.notifyListeners(this.getStateWithMute());
  }

  /**
   * Unmute the display (show current timeline state)
   *
   * This method:
   * - Sets isMuted to false
   * - Notifies listeners with updated state (includes isMuted: false)
   *
   * When unmuted:
   * - Display component immediately shows currentBlock.color
   * - User "catches up" to live event state
   *
   * Validates: Requirements 5.3, 5.4
   */
  unmute(): void {
    this.isMuted = false;
    this.notifyListeners(this.getStateWithMute());
  }

  /**
   * Toggle mute state
   *
   * If currently muted, calls unmute().
   * If currently unmuted, calls mute().
   *
   * Validates: Requirements 5.6
   */
  toggleMute(): void {
    if (this.isMuted) {
      this.unmute();
    } else {
      this.mute();
    }
  }

  /**
   * Get current mute state
   *
   * Returns the current boolean value of isMuted.
   *
   * Validates: Requirements 5.7
   *
   * @returns true if muted, false if unmuted
   */
  isMutedState(): boolean {
    return this.isMuted;
  }

  /**
   * Get current timeline state with mute information
   *
   * Returns the result of getStateWithMute(), which merges:
   * - EventLoop state (isPlaying, currentBlock, progress, etc.)
   * - Controller mute state (isMuted)
   *
   * Validates: Requirements 11.2
   *
   * @returns The current timeline state including mute state
   */
  getCurrentState(): TimelineState {
    return this.getStateWithMute();
  }

  /**
   * Merge EventLoop state with mute state
   *
   * This private method:
   * - Gets current state from eventLoop.getCurrentState()
   * - Spreads all properties from EventLoop state
   * - Overrides isMuted property with Controller's isMuted value
   *
   * EventLoop always returns isMuted: false in its state.
   * Controller adds the real user mute state here.
   *
   * Validates: Requirements 11.6
   *
   * @returns Timeline state with merged mute state
   */
  private getStateWithMute(): TimelineState {
    // Get EventLoop state (contains isMuted: false)
    const eventLoopState = this.eventLoop.getCurrentState();

    // Spread EventLoop state and override isMuted with Controller's value
    return {
      ...eventLoopState,
      isMuted: this.isMuted,
    };
  }

  /**
   * Subscribe to timeline state changes
   *
   * This method:
   * - Adds the listener function to the stateListeners Set
   * - Returns an unsubscribe function that removes the listener from the Set
   *
   * The unsubscribe function is a closure that captures the listener reference,
   * allowing the caller to remove this specific listener later.
   *
   * Usage:
   * ```typescript
   * const unsubscribe = controller.subscribe((state) => {
   *   console.log('State changed:', state);
   * });
   *
   * // Later, to unsubscribe:
   * unsubscribe();
   * ```
   *
   * Validates: Requirements 11.2, 11.3
   *
   * @param listener - Callback function to invoke on state changes
   * @returns Unsubscribe function to remove this listener
   */
  subscribe(listener: StateListener): () => void {
    // Add listener to Set
    this.stateListeners.add(listener);

    // Return unsubscribe function (closure captures listener reference)
    return () => {
      this.stateListeners.delete(listener);
    };
  }

  /**
   * Notify all subscribed listeners of state changes
   *
   * This private method:
   * - Iterates over all listeners in the stateListeners Set
   * - Calls each listener with the provided state
   *
   * Called whenever timeline state changes:
   * - EventLoop emits state change (via constructor callback)
   * - Mute/unmute called (explicitly)
   * - Stop called (explicitly)
   *
   * Validates: Requirements 11.4, 11.5
   *
   * @param state - The timeline state to pass to each listener
   */
  private notifyListeners(state: TimelineState): void {
    // Iterate over all listeners and call each with the state
    for (const listener of this.stateListeners) {
      listener(state);
    }
  }
}
