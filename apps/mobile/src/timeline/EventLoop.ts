/**
 * EventLoop - RAF-based timeline executor for the Timeline Animation System
 *
 * Responsibilities:
 * - Tick through blocks using requestAnimationFrame
 * - Track current block, elapsed time, loop count
 * - Resolve random durations per-loop
 * - Notify Controller of state changes
 * - Optimize static blocks (skip RAF loop)
 */

import type { Block, Instructions, TimelineState } from './types';

/**
 * EventLoop manages the core timeline execution using requestAnimationFrame.
 * It advances through blocks, tracks progress, resolves random durations,
 * and notifies the Controller of state changes.
 */
export class EventLoop {
  // Current instructions being executed
  private instructions: Instructions | null = null;

  // Resolved sequence with random durations converted to concrete numbers
  private currentSequence: Block[] = [];

  // Current position in the sequence
  private currentBlockIndex: number = 0;

  // Time elapsed in the current block (milliseconds)
  private elapsedInBlock: number = 0;

  // Number of completed loop iterations
  private loopCount: number = 0;

  // Playback state
  private isPlaying: boolean = false;

  // RAF callback ID for cancellation
  private rafId: number | null = null;

  // Last timestamp from performance.now() for delta calculation
  private lastTimestamp: number = 0;

  // Callback for state changes
  private onStateChange: (state: TimelineState) => void;

  /**
   * Creates a new EventLoop instance
   * @param onStateChange - Callback invoked when timeline state changes
   */
  constructor(onStateChange: (state: TimelineState) => void) {
    this.onStateChange = onStateChange;
  }

  /**
   * Load a new sequence of instructions and prepare for playback
   *
   * This method:
   * - Validates the sequence is not empty (logs warning and returns if empty)
   * - Stops any currently playing animation
   * - Stores instructions and resolves random durations
   * - Resets playback position and loop count
   * - Emits state change
   *
   * Validates: Requirements 2.6, 2.7, 13.5
   *
   * @param instructions - The instructions to load
   */
  loadSequence(instructions: Instructions): void {
    // Validate sequence is not empty
    if (!instructions.sequence || instructions.sequence.length === 0) {
      console.warn('[EventLoop] Empty sequence provided, ignoring');
      return;
    }

    // Stop current animation if playing
    if (this.isPlaying) {
      this.pause();
    }

    // Store instructions and resolve random durations
    this.instructions = instructions;
    this.currentSequence = this.resolveSequence(instructions.sequence);

    // Reset playback state
    this.currentBlockIndex = 0;
    this.elapsedInBlock = 0;
    this.loopCount = 0;

    // Emit state change
    this.emitStateChange();
  }

  /**
   * Resolve random durations in a sequence
   *
   * Maps over the sequence and resolves each block's duration via resolveDuration().
   * RandomRange durations are converted to random integers between min and max (inclusive).
   * Numeric durations are returned unchanged.
   *
   * This method is called:
   * - When loadSequence() is called (initial resolution)
   * - When a loop restarts (re-resolve for natural variation)
   *
   * Validates: Requirements 1.5, 12.1, 12.2, 12.3, 12.4, 12.5
   *
   * @param sequence - The sequence to resolve
   * @returns The resolved sequence with all durations as numbers
   */
  private resolveSequence(sequence: Block[]): Block[] {
    return sequence.map((block) => ({
      ...block,
      duration: this.resolveDuration(block.duration),
    }));
  }

  /**
   * Resolve a duration value to a concrete number
   *
   * - If duration is already a number, returns it unchanged
   * - If duration is a RandomRange, generates a random integer between min and max (inclusive)
   *
   * Random generation uses: Math.floor(Math.random() * (max - min + 1)) + min
   * This ensures both min and max are possible values.
   *
   * Validates: Requirements 1.5, 12.1, 12.4
   *
   * @param duration - The duration to resolve (number or RandomRange)
   * @returns The resolved numeric duration
   */
  private resolveDuration(duration: number | { min: number; max: number }): number {
    // If already a number, return unchanged
    if (typeof duration === 'number') {
      return duration;
    }

    // Generate random integer between min and max (inclusive)
    return Math.floor(Math.random() * (duration.max - duration.min + 1)) + duration.min;
  }

  /**
   * RAF tick loop - advances timeline by one frame
   *
   * This method:
   * - Returns early if not playing
   * - Calculates delta time since last tick
   * - Updates lastTimestamp
   * - Calls advanceTime with deltaMs
   * - Schedules next tick via requestAnimationFrame
   *
   * Validates: Requirements 3.1, 3.2
   */
  private tick = (): void => {
    // Return early if not playing
    if (!this.isPlaying) {
      return;
    }

    // Calculate deltaMs using performance.now()
    const now = performance.now();
    const deltaMs = now - this.lastTimestamp;

    // Update lastTimestamp to current time
    this.lastTimestamp = now;

    // Advance the timeline
    this.advanceTime(deltaMs);

    // Schedule next tick
    this.rafId = requestAnimationFrame(this.tick);
  };

  /**
   * Advance timeline by deltaMs
   *
   * This method:
   * - Gets the current block from currentSequence[currentBlockIndex]
   * - If no block exists, pauses and returns
   * - Adds deltaMs to elapsedInBlock
   * - Gets block duration via getBlockDuration()
   * - If elapsedInBlock >= blockDuration, calls moveToNextBlock()
   * - Emits state change
   *
   * Validates: Requirements 3.2, 3.3
   *
   * @param deltaMs - Milliseconds elapsed since last tick
   */
  private advanceTime(deltaMs: number): void {
    // Get current block
    const currentBlock = this.currentSequence[this.currentBlockIndex];

    // If no block exists, pause and return
    if (!currentBlock) {
      this.pause();
      return;
    }

    // Add deltaMs to elapsed time
    this.elapsedInBlock += deltaMs;

    // Get block duration
    const blockDuration = this.getBlockDuration(currentBlock);

    // Check if block is complete
    if (this.elapsedInBlock >= blockDuration) {
      this.moveToNextBlock();
    }

    // Emit state change
    this.emitStateChange();
  }

  /**
   * Move to the next block in the sequence
   *
   * This method:
   * - Increments currentBlockIndex
   * - Resets elapsedInBlock to 0
   * - If currentBlockIndex >= currentSequence.length, calls handleSequenceComplete()
   *
   * Called by advanceTime() when the current block's duration has elapsed.
   *
   * Validates: Requirements 3.3
   */
  private moveToNextBlock(): void {
    // Move to next block
    this.currentBlockIndex++;

    // Reset elapsed time for the new block
    this.elapsedInBlock = 0;

    // Check if we've reached the end of the sequence
    if (this.currentBlockIndex >= this.currentSequence.length) {
      this.handleSequenceComplete();
    }
  }

  /**
   * Handle sequence completion and determine whether to loop or pause
   *
   * This method is called when the EventLoop advances past the end of the sequence.
   * It checks the loop configuration and either:
   * - Restarts the loop if loop === true (infinite loop)
   * - Restarts the loop if loop is a number and loopCount < loop - 1
   * - Pauses if no more loops remain
   *
   * Returns early and pauses if no instructions are loaded.
   *
   * Validates: Requirements 2.3, 2.4, 2.5, 3.4
   */
  private handleSequenceComplete(): void {
    // Return early and pause if no instructions loaded
    if (!this.instructions) {
      this.pause();
      return;
    }

    const { loop } = this.instructions;

    // Check if we should restart the loop
    if (loop === true) {
      // Infinite loop: restart immediately
      this.restartLoop();
    } else if (typeof loop === 'number' && this.loopCount < loop - 1) {
      // Finite loop: restart if we haven't completed all iterations
      // Note: loopCount is 0-indexed, so loopCount < loop - 1 means we need more iterations
      this.restartLoop();
    } else {
      // No more loops: pause at the final block's color
      this.pause();
    }
  }

  /**
   * Restart the loop iteration
   *
   * This method:
   * - Increments loopCount
   * - Resets currentBlockIndex to 0
   * - Resets elapsedInBlock to 0
   * - Re-resolves sequence via resolveSequence(instructions.sequence) for fresh random durations
   *
   * Called by handleSequenceComplete() when the sequence should loop again.
   * Ensures random durations are freshly resolved on each loop iteration.
   *
   * Validates: Requirements 3.5, 3.6
   */
  private restartLoop(): void {
    // Increment loop count
    this.loopCount++;

    // Reset block index to start of sequence
    this.currentBlockIndex = 0;

    // Reset elapsed time in current block
    this.elapsedInBlock = 0;

    // Re-resolve sequence to get fresh random durations
    if (this.instructions) {
      this.currentSequence = this.resolveSequence(this.instructions.sequence);
    }
  }

  /**
   * Start playing the loaded sequence
   *
   * This method:
   * - Returns early if already playing or no sequence loaded
   * - Sets isPlaying to true
   * - Detects static blocks (single infinite non-transition block)
   * - If static: emits state once and returns (no RAF loop)
   * - If not static: starts RAF tick loop
   *
   * Validates: Requirements 2.7, 6.1, 6.2, 6.3, 6.4, 6.5, 13.2, 13.3
   */
  play(): void {
    // Return early if already playing or no sequence loaded
    if (this.isPlaying || this.currentSequence.length === 0) {
      return;
    }

    // Set playing state
    this.isPlaying = true;

    // Detect static block optimization
    if (this.isStaticBlock()) {
      // Single infinite non-transition block: emit state once, no RAF loop
      this.emitStateChange();
      return;
    }

    // Start RAF tick loop for dynamic sequences
    this.lastTimestamp = performance.now();
    this.tick();
    this.emitStateChange();
  }

  /**
   * Detect if the current sequence is a static block
   *
   * A static block is:
   * - Single block (sequence length === 1)
   * - No looping (loop is false)
   * - Infinite duration (duration === Infinity)
   * - Non-transition (isTransition === false)
   *
   * Static blocks can skip the RAF loop entirely for zero CPU overhead.
   *
   * Validates: Requirements 6.1
   *
   * @returns true if this is a static block
   */
  private isStaticBlock(): boolean {
    // Must have exactly one block
    if (this.currentSequence.length !== 1) {
      return false;
    }

    // Must not be looping
    if (this.instructions?.loop) {
      return false;
    }

    const block = this.currentSequence[0];

    // Resolve duration to a number
    const duration =
      typeof block.duration === 'number' ? block.duration : Infinity;

    // Must be non-transition and infinite duration
    return !block.isTransition && duration === Infinity;
  }

  /**
   * Pause the EventLoop
   *
   * This method:
   * - Returns early if not playing (no-op)
   * - Sets isPlaying to false
   * - If rafId is not null, cancels the RAF callback and sets rafId to null
   * - Emits state change
   *
   * When paused, the EventLoop preserves:
   * - Current block position (currentBlockIndex)
   * - Elapsed time in current block (elapsedInBlock)
   * - Loop count (loopCount)
   *
   * This allows play() to resume from the exact same position.
   *
   * Validates: Requirements 2.8, 3.9, 13.4
   */
  pause(): void {
    // Return early if not playing
    if (!this.isPlaying) {
      return;
    }

    // Set isPlaying to false
    this.isPlaying = false;

    // Cancel RAF callback if active
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }

    // Emit state change
    this.emitStateChange();
  }

  /**
   * Stop the EventLoop and clear all timeline state
   *
   * This method:
   * - Calls pause() to cancel the RAF loop and set isPlaying to false
   * - Resets currentBlockIndex to 0
   * - Resets elapsedInBlock to 0
   * - Resets loopCount to 0
   * - Clears currentSequence (empty array)
   * - Clears instructions (null)
   * - Emits state change
   *
   * After calling stop(), getCurrentState() returns a "stopped" state where:
   * - isPlaying === false
   * - currentBlockIndex === 0
   * - loopCount === 0
   * - currentBlock === null
   * - previousBlock === null
   *
   * This fully resets the EventLoop to its initial state.
   *
   * Validates: Requirements 2.9
   */
  stop(): void {
    // Pause to cancel RAF loop and set isPlaying to false
    this.pause();

    // Reset timeline position
    this.currentBlockIndex = 0;
    this.elapsedInBlock = 0;
    this.loopCount = 0;

    // Clear sequence and instructions
    this.currentSequence = [];
    this.instructions = null;

    // Emit state change
    this.emitStateChange();
  }

  /**
   * Emit state change to subscribers
   *
   * Calls the onStateChange callback with the current timeline state.
   * This notifies the Controller of state changes so it can merge with mute state
   * and propagate to React components via TimelineProvider.
   *
   * Called whenever timeline state changes:
   * - Block advances
   * - Play/pause state changes
   * - Sequence loads
   * - Each RAF tick (for progress updates)
   *
   * Validates: Requirements 3.8
   */
  private emitStateChange(): void {
    this.onStateChange(this.getCurrentState());
  }

  /**
   * Get the current timeline state
   *
   * This method constructs a TimelineState object containing:
   * - Current playback status (isPlaying)
   * - Current block index and block object
   * - Previous block for transition calculations
   * - Elapsed time and progress in current block
   * - Loop count
   *
   * previousBlock logic:
   * - If currentBlockIndex > 0: previous block in sequence
   * - Else if loopCount > 0 and sequence not empty: last block of previous loop
   * - Else: null (first block of first loop)
   *
   * progress calculation:
   * - If currentBlock exists: elapsedInBlock / getBlockDuration(currentBlock)
   * - Else: 0
   *
   * isMuted is always false here - Controller adds the real mute state.
   *
   * Validates: Requirements 3.7, 10.1-10.7, 10.9
   *
   * @returns The current timeline state
   */
  getCurrentState(): TimelineState {
    // Get current block from sequence or null if out of bounds
    const currentBlock = this.currentSequence[this.currentBlockIndex] || null;

    // Determine previousBlock based on position and loop count
    let previousBlock: Block | null = null;
    
    if (this.currentBlockIndex > 0) {
      // Normal case: use previous block in sequence
      previousBlock = this.currentSequence[this.currentBlockIndex - 1];
    } else if (this.loopCount > 0 && this.currentSequence.length > 0) {
      // Loop restart: use last block of previous loop iteration
      previousBlock = this.currentSequence[this.currentSequence.length - 1];
    }
    // Otherwise previousBlock remains null (first block of first loop)

    // Calculate progress (0.0 → 1.0)
    let progress = 0;
    if (currentBlock) {
      const blockDuration = this.getBlockDuration(currentBlock);
      progress = blockDuration > 0 ? this.elapsedInBlock / blockDuration : 0;
    }

    return {
      isPlaying: this.isPlaying,
      currentBlockIndex: this.currentBlockIndex,
      currentBlock,
      previousBlock,
      elapsedInBlock: this.elapsedInBlock,
      loopCount: this.loopCount,
      progress,
      isMuted: false, // Controller will add real mute state
    };
  }

  /**
   * Get the duration of a block in milliseconds
   *
   * Returns block.duration if it's already a number.
   * If duration is a RandomRange object (should already be resolved by resolveSequence),
   * returns duration.max as a fallback.
   *
   * In practice, durations should already be resolved to numbers by resolveSequence(),
   * but this method handles the RandomRange type for safety.
   *
   * Validates: Requirements 3.8
   *
   * @param block - The block to get duration for
   * @returns The block's duration in milliseconds
   */
  private getBlockDuration(block: Block): number {
    // If duration is already a number, return it
    if (typeof block.duration === 'number') {
      return block.duration;
    }
    
    // Fallback: if duration is a RandomRange, return max
    return block.duration.max;
  }
}
