/**
 * Timeline Animation System - Type Definitions
 *
 * This module defines the core types for the block-based animation system
 * that powers synchronized light effects in AnAwesomeWave mobile app.
 */

/**
 * RandomRange - Specifies a duration range for natural timing variation
 *
 * When a Block's duration is a RandomRange, the EventLoop resolves a random
 * value between min and max (inclusive) each time the block is played.
 * This creates natural variation in effects like twinkle.
 */
export interface RandomRange {
  /** Minimum duration in milliseconds */
  min: number;
  /** Maximum duration in milliseconds */
  max: number;
}

/**
 * Block - A single timed instruction defining target color and transition behavior
 *
 * Blocks are the fundamental unit of the timeline system. Each block specifies:
 * - What color to show
 * - How long to hold that color
 * - Whether to fade or snap to the color
 */
export interface Block {
  /** Optional identifier for debugging (e.g., 'dark-wait', 'fade-to-white') */
  id?: string;
  
  /** Target color in CSS format: 'red', '#FF0000', 'rgb(255,0,0)', 'rgba(255,0,0,0.5)' */
  color: string;
  
  /** 
   * Hold time at this color in milliseconds, or a random range
   * - number: Exact duration
   * - RandomRange: Random value between min/max resolved per-loop
   * - Infinity: Hold indefinitely (static block optimization applies)
   */
  duration: number | RandomRange;
  
  /** 
   * If true, fade from previous color to this color over the duration
   * If false, instantly snap to this color at block start
   */
  isTransition: boolean;
}

/**
 * Instructions - Top-level effect definition containing sequence and loop config
 *
 * Instructions are sent from the server or defined locally as pre-built effects.
 * They contain the complete specification for a light animation.
 */
export interface Instructions {
  /** Effect identifier (e.g., 'twinkle', 'pulse', 'solid-blue') */
  id: string;
  
  /** Ordered array of blocks to execute */
  sequence: Block[];
  
  /** 
   * Loop configuration:
   * - true: Repeat infinitely until stopped or new instructions loaded
   * - false: Play sequence once and pause at final block's color
   * - number N: Play sequence exactly N times and pause at final color
   */
  loop: boolean | number;
}

/**
 * TimelineState - Shared state interface consumed by React components
 *
 * This state is emitted by EventLoop, merged with mute state by Controller,
 * and exposed to React components via TimelineProvider Context.
 */
export interface TimelineState {
  /** EventLoop is actively ticking via requestAnimationFrame */
  isPlaying: boolean;
  
  /** Index of current block in sequence (0-based) */
  currentBlockIndex: number;
  
  /** Current block object (null if no sequence loaded or stopped) */
  currentBlock: Block | null;
  
  /** 
   * Previous block for transition "from" color calculations
   * - null: First block of first loop
   * - Block: Last block of previous loop (if loopCount > 0) or previous block in sequence
   */
  previousBlock: Block | null;
  
  /** Milliseconds elapsed in current block (resets on block advance) */
  elapsedInBlock: number;
  
  /** Number of completed loop iterations (0 on first play) */
  loopCount: number;
  
  /** Progress through current block (0.0 → 1.0, calculated as elapsedInBlock / duration) */
  progress: number;
  
  /** User has muted display (shows gray while timeline continues running) */
  isMuted: boolean;
}

/**
 * StateListener - Callback function for timeline state changes
 *
 * Listeners are registered via Controller.subscribe() and notified whenever
 * timeline state changes (block advance, play/pause, mute/unmute).
 */
export type StateListener = (state: TimelineState) => void;
