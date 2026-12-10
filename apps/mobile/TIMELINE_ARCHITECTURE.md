# Timeline Animation Architecture

**Version**: 1.0 MVP (Single-Track)  
**Last Updated**: 2025-01-XX

---

## Overview

A single-track, block-based animation system for synchronized light effects. Effects are defined as sequences of color blocks with optional transitions, played by an EventLoop and rendered via React Native Reanimated.

**Key Design Principles**:

- **Single Track for MVP**: One sequence of blocks plays at a time
- **Reanimated-Driven**: All interpolation delegated to Reanimated (UI thread, 60fps)
- **Reactive State**: React Context provides Controller state to Display
- **Simple Transitions**: `isTransition: boolean` flag triggers fades between blocks
- **Random Timing Support**: Durations can be constant or random ranges (resolved per-loop)
- **Loop Control**: Effects run once or infinitely
- **User Mute**: Users can pause display (show gray) while timeline continues running in background

---

## System Architecture

```
┌─────────────────┐
│  Instructions   │  ← JSON definition of effect (from server or local)
└────────┬────────┘
         │ loadInstructions()
         ▼
┌─────────────────┐
│   Controller    │  ← Manages EventLoop lifecycle, exposes state
└────────┬────────┘
         │ play() / pause() / stop()
         ▼
┌─────────────────┐
│   Event Loop    │  ← RAF-based timeline, advances through blocks
└────────┬────────┘
         │ getCurrentState()
         ▼
┌─────────────────┐
│ React Context   │  ← Reactive bridge: EventLoop state → React
└────────┬────────┘
         │ useTimelineState()
         ▼
┌─────────────────┐
│     Display     │  ← Reanimated consumes state, interpolates colors
└─────────────────┘
```

---

## Entity Definitions

### Block

A single timed instruction in the sequence.

```typescript
interface Block {
  id?: string; // Optional identifier for debugging
  color: string; // Target color (CSS color string: 'red', '#FF0000', 'rgb(255,0,0)')
  duration: number | RandomRange; // Hold time at this color (ms)
  isTransition: boolean; // If true, fade from previous block's color to this color
}

interface RandomRange {
  min: number; // Minimum duration (ms)
  max: number; // Maximum duration (ms)
}
```

**Duration Semantics**:

- `duration` = **hold time** at the target color (after transition completes)
- If `isTransition: true`, the fade happens **during** this block's duration
- Transition progress: `elapsedInBlock / duration` (0 → 1 over block lifetime)

**Example: Instant Color Change**

```typescript
{
  color: 'blue',
  duration: 2000,
  isTransition: false  // Jump to blue immediately, hold for 2000ms
}
```

**Example: Smooth Fade**

```typescript
{
  color: 'white',
  duration: 3000,
  isTransition: true  // Fade from previous color to white over 3000ms
}
```

**Example: Random Timing**

```typescript
{
  color: 'black',
  duration: { min: 1000, max: 5000 },  // Wait random 1-5 seconds
  isTransition: false
}
```

---

### Instructions

Top-level effect definition (sent from server or defined locally).

```typescript
interface Instructions {
  id: string; // Effect identifier (e.g., 'twinkle', 'pulse', 'solid-blue')
  sequence: Block[]; // Ordered array of blocks
  loop: boolean | number; // true = infinite, false = play once, number = repeat N times
}
```

**Example: Twinkle Effect**

```typescript
const twinkleInstructions: Instructions = {
  id: 'twinkle',
  sequence: [
    {
      color: 'black',
      duration: { min: 1000, max: 5000 }, // Random wait in darkness
      isTransition: false,
    },
    {
      color: 'white',
      duration: { min: 1000, max: 3000 }, // Fade to white over random duration
      isTransition: true,
    },
    {
      color: 'black',
      duration: { min: 1000, max: 3000 }, // Fade back to black over random duration
      isTransition: true,
    },
  ],
  loop: true, // Repeat infinitely
};
```

**Example: One-Shot Fade**

```typescript
const fadeToRedInstructions: Instructions = {
  id: 'fade-to-red',
  sequence: [
    { color: 'black', duration: 0, isTransition: false }, // Start black
    { color: 'red', duration: 2000, isTransition: true }, // Fade to red over 2s
  ],
  loop: false, // Play once and stop
};
```

---

## Core Classes

### 1. Controller

**Responsibilities**:

- Load instructions and initialize EventLoop
- Control playback (play, pause, stop)
- Expose current state to React (via Context)
- **Auto-play new instructions** (override any active animation)
- **Manage user mute state** (hide display without stopping timeline)

```typescript
class Controller {
  private eventLoop: EventLoop;
  private stateListeners: Set<StateListener> = new Set();
  private isMuted: boolean = false;

  constructor() {
    this.eventLoop = new EventLoop((state) => this.notifyListeners(this.getStateWithMute()));
  }

  // ===== PUBLIC API =====

  loadInstructions(instructions: Instructions): void {
    // Load new instructions (stops current animation if playing)
    this.eventLoop.loadSequence(instructions);

    // Auto-play immediately (override behavior)
    // Note: Does NOT clear mute state - user's preference persists
    this.play();
  }

  play(): void {
    this.eventLoop.play();
  }

  pause(): void {
    this.eventLoop.pause();
  }

  stop(): void {
    this.eventLoop.stop();
    this.notifyListeners(this.getStateWithMute());
  }

  // ===== MUTE API =====

  mute(): void {
    this.isMuted = true;
    this.notifyListeners(this.getStateWithMute());
  }

  unmute(): void {
    this.isMuted = false;
    this.notifyListeners(this.getStateWithMute());
  }

  toggleMute(): void {
    this.isMuted ? this.unmute() : this.mute();
  }

  isMutedState(): boolean {
    return this.isMuted;
  }

  // ===== STATE ACCESS =====

  getCurrentState(): TimelineState {
    return this.getStateWithMute();
  }

  private getStateWithMute(): TimelineState {
    return {
      ...this.eventLoop.getCurrentState(),
      isMuted: this.isMuted,
    };
  }

  // ===== STATE SUBSCRIPTION (for React Context) =====

  subscribe(listener: StateListener): () => void {
    this.stateListeners.add(listener);
    return () => this.stateListeners.delete(listener);
  }

  private notifyListeners(state: TimelineState): void {
    this.stateListeners.forEach((listener) => listener(state));
  }
}

type StateListener = (state: TimelineState) => void;
```

**Key Mute Behavior**:

- `mute()`: Display shows gray, EventLoop continues running
- `unmute()`: Display shows current timeline state (catches up to latest instruction)
- `loadInstructions()`: Does NOT clear mute state (user preference persists across instruction changes)
- `stop()`: Clears everything including mute state (session ended)

---

### 2. EventLoop

**Responsibilities**:

- Tick through blocks using `requestAnimationFrame`
- Track current block, elapsed time, loop count
- Resolve random durations **per-loop** (new random values on each iteration)
- Notify Controller of state changes

```typescript
class EventLoop {
  private instructions: Instructions | null = null;
  private currentSequence: Block[] = []; // Current resolved sequence (random values populated)
  private currentBlockIndex: number = 0;
  private elapsedInBlock: number = 0; // ms elapsed in current block
  private loopCount: number = 0;
  private isPlaying: boolean = false;
  private rafId: number | null = null;
  private lastTimestamp: number = 0;
  private onStateChange: (state: TimelineState) => void;

  constructor(onStateChange: (state: TimelineState) => void) {
    this.onStateChange = onStateChange;
  }

  // ===== PUBLIC API =====

  loadSequence(instructions: Instructions): void {
    // Validate sequence is not empty
    if (!instructions.sequence || instructions.sequence.length === 0) {
      console.warn('[EventLoop] Empty sequence provided, ignoring');
      return;
    }

    // Stop any currently running animation
    if (this.isPlaying) {
      this.pause();
    }

    this.instructions = instructions;
    this.currentSequence = this.resolveSequence(instructions.sequence);
    this.currentBlockIndex = 0;
    this.elapsedInBlock = 0;
    this.loopCount = 0;
    this.emitStateChange();
  }

  play(): void {
    if (this.isPlaying || !this.currentSequence.length) return;
    this.isPlaying = true;
    this.lastTimestamp = performance.now();
    this.tick();
    this.emitStateChange();
  }

  pause(): void {
    if (!this.isPlaying) return;
    this.isPlaying = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.emitStateChange();
  }

  stop(): void {
    this.pause();
    this.currentBlockIndex = 0;
    this.elapsedInBlock = 0;
    this.loopCount = 0;
    // Clear current sequence to signal stopped state
    this.currentSequence = [];
    this.instructions = null;
    this.emitStateChange();
  }

  getCurrentState(): TimelineState {
    const currentBlock = this.currentSequence[this.currentBlockIndex] || null;

    // Handle previousBlock for loop restarts
    let prevBlock: Block | null = null;
    if (this.currentBlockIndex > 0) {
      // Normal case: previous block in sequence
      prevBlock = this.currentSequence[this.currentBlockIndex - 1];
    } else if (this.loopCount > 0 && this.currentSequence.length > 0) {
      // Loop restart: previous block is last block of sequence
      prevBlock = this.currentSequence[this.currentSequence.length - 1];
    }

    return {
      isPlaying: this.isPlaying,
      currentBlockIndex: this.currentBlockIndex,
      currentBlock,
      previousBlock: prevBlock,
      elapsedInBlock: this.elapsedInBlock,
      loopCount: this.loopCount,
      progress: currentBlock ? this.elapsedInBlock / this.getBlockDuration(currentBlock) : 0,
      isMuted: false, // Controller will add actual mute state
    };
  }

  // ===== PRIVATE: ANIMATION LOOP =====

  private tick = (): void => {
    if (!this.isPlaying) return;

    const now = performance.now();
    const deltaMs = now - this.lastTimestamp;
    this.lastTimestamp = now;

    this.advanceTime(deltaMs);

    this.rafId = requestAnimationFrame(this.tick);
  };

  private advanceTime(deltaMs: number): void {
    const currentBlock = this.currentSequence[this.currentBlockIndex];
    if (!currentBlock) {
      this.pause();
      return;
    }

    this.elapsedInBlock += deltaMs;
    const blockDuration = this.getBlockDuration(currentBlock);

    // Check if block is complete
    if (this.elapsedInBlock >= blockDuration) {
      this.moveToNextBlock();
    }

    this.emitStateChange();
  }

  private moveToNextBlock(): void {
    this.currentBlockIndex++;
    this.elapsedInBlock = 0;

    // Check if sequence is complete
    if (this.currentBlockIndex >= this.currentSequence.length) {
      this.handleSequenceComplete();
    }
  }

  private handleSequenceComplete(): void {
    if (!this.instructions) {
      this.pause();
      return;
    }

    const { loop } = this.instructions;

    if (loop === true) {
      // Infinite loop: restart with new random values
      this.restartLoop();
    } else if (typeof loop === 'number' && this.loopCount < loop - 1) {
      // Finite loop: continue if under limit (loop count is 0-indexed)
      this.restartLoop();
    } else {
      // No more loops: stop
      this.pause();
    }
  }

  private restartLoop(): void {
    this.loopCount++;
    this.currentBlockIndex = 0;
    this.elapsedInBlock = 0;

    // Re-resolve random durations for new loop iteration
    if (this.instructions) {
      this.currentSequence = this.resolveSequence(this.instructions.sequence);
    }
  }

  // ===== PRIVATE: RANDOM VALUE RESOLUTION =====

  private resolveSequence(sequence: Block[]): Block[] {
    return sequence.map((block) => ({
      ...block,
      duration: this.resolveDuration(block.duration),
    }));
  }

  private resolveDuration(duration: number | RandomRange): number {
    if (typeof duration === 'number') {
      return duration;
    }
    // Random range: pick value between min and max
    return Math.floor(Math.random() * (duration.max - duration.min + 1)) + duration.min;
  }

  private getBlockDuration(block: Block): number {
    // Duration should already be resolved to number by resolveSequence()
    return typeof block.duration === 'number' ? block.duration : block.duration.max;
  }

  private emitStateChange(): void {
    this.onStateChange(this.getCurrentState());
  }
}
```

---

### 3. TimelineState

Shared state interface consumed by React components.

```typescript
interface TimelineState {
  isPlaying: boolean;
  currentBlockIndex: number;
  currentBlock: Block | null;
  previousBlock: Block | null; // Needed for transition "from" color
  elapsedInBlock: number; // ms elapsed in current block
  loopCount: number; // Number of completed loops (0 = first play)
  progress: number; // 0.0 → 1.0 progress through current block
  isMuted: boolean; // User mute state (display shows gray when true)
}
```

**Why `previousBlock`?**  
When `currentBlock.isTransition === true`, we need to fade **from** `previousBlock.color` **to** `currentBlock.color`. Display component uses this to determine interpolation endpoints.

**Why `isMuted`?**  
Users can pause their display (show gray) while the EventLoop continues running. This allows them to "catch up" to the latest instruction when they resume, rather than resuming from the exact moment they paused. Essential for live event synchronization.

**Edge Case Handling**:

- **First block with `isTransition: true`**: No previous block exists
  - **Fallback**: Fade from current color (gray initially)
- **Loop restart**: Previous block is the **last block** of the sequence

---

## React Integration

### Context Provider

Wraps the app and provides Controller state reactively.

```typescript
// TimelineContext.tsx

const TimelineContext = React.createContext<TimelineContextValue | null>(null);

interface TimelineContextValue {
  controller: Controller;
  state: TimelineState;
}

export function TimelineProvider({ children }: { children: React.ReactNode }) {
  const controllerRef = useRef<Controller>(new Controller());
  const [state, setState] = useState<TimelineState>(controllerRef.current.getCurrentState());

  useEffect(() => {
    const unsubscribe = controllerRef.current.subscribe((newState) => {
      setState(newState);
    });
    return unsubscribe;
  }, []);

  return (
    <TimelineContext.Provider value={{ controller: controllerRef.current, state }}>
      {children}
    </TimelineContext.Provider>
  );
}

export function useTimeline(): TimelineContextValue {
  const context = useContext(TimelineContext);
  if (!context) {
    throw new Error('useTimeline must be used within TimelineProvider');
  }
  return context;
}
```

---

### Display Component

Consumes timeline state and delegates interpolation to Reanimated.

```typescript
// Display.tsx

import Animated, { useSharedValue, useAnimatedStyle, withTiming, Easing } from 'react-native-reanimated';
import { useTimeline } from '@/providers/TimelineProvider';
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';

export default function Display({ children }: { children?: React.ReactNode }) {
  const { state } = useTimeline();
  const colorValue = useSharedValue('gray');  // Initial backdrop color

  useEffect(() => {
    // Priority 1: If muted, always show gray (user paused display)
    if (state.isMuted) {
      colorValue.value = 'gray';
      return;
    }

    // Priority 2: Handle stop state - revert to gray
    if (!state.isPlaying && state.currentBlockIndex === 0 && state.loopCount === 0 && !state.currentBlock) {
      colorValue.value = 'gray';
      return;
    }

    if (!state.currentBlock) {
      // No block loaded, stay at current color
      return;
    }

    const { currentBlock, previousBlock } = state;

    if (currentBlock.isTransition && previousBlock) {
      // Smooth transition: fade from previousBlock.color to currentBlock.color
      const toColor = currentBlock.color;
      const duration = typeof currentBlock.duration === 'number'
        ? currentBlock.duration
        : currentBlock.duration.max; // Fallback (should be resolved by EventLoop)

      // Start fade immediately
      colorValue.value = withTiming(toColor, {
        duration,
        easing: Easing.inOut(Easing.ease)
      });
    } else if (currentBlock.isTransition && !previousBlock) {
      // First block with transition: fade from black (or current color)
      const toColor = currentBlock.color;
      const duration = typeof currentBlock.duration === 'number'
        ? currentBlock.duration
        : currentBlock.duration.max;

      colorValue.value = withTiming(toColor, {
        duration,
        easing: Easing.inOut(Easing.ease)
      });
    } else {
      // Instant color change
      colorValue.value = currentBlock.color;
    }
  }, [state.currentBlockIndex, state.currentBlock, state.isPlaying, state.isMuted]);

  const animatedStyle = useAnimatedStyle(() => ({
    backgroundColor: colorValue.value
  }));

  return (
    <Animated.View style={[styles.backdrop, animatedStyle]}>
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center'
  }
});
```

**Key Decision: When to Trigger Fade**

The `useEffect` dependencies are `[state.currentBlockIndex, state.currentBlock, state.isPlaying, state.isMuted]`, meaning:

- **Priority check**: If `isMuted === true`, show gray immediately (user paused)
- Fade starts **immediately** when a new block becomes active (if not muted)
- Reanimated interpolates over `duration` milliseconds
- If EventLoop advances to the next block before fade completes, a new fade starts (smooth handoff)
- Stop state triggers revert to gray

**Edge Case: First Block Transition**

```typescript
if (currentBlock.isTransition && previousBlock) {
  // Normal fade from previous block
} else if (currentBlock.isTransition && !previousBlock) {
  // First block with transition: fade from current color (which starts as 'gray')
  // This creates a smooth fade-in effect
}
```

---

## Usage Example: Party Screen Integration

### Current Flow (Discrete Colors)

```typescript
// party/[id].tsx (current)
const backdrop = (() => {
  if (!isPlaying) return 'gray';
  if (lastLightEvent?.group === 'solid') return lastLightEvent.name;
  if (lastLightEvent?.name === 'twinkle') return 'black'; // Static fallback
  return 'gray';
})();

<View style={{ backgroundColor: backdrop }}>
  {/* ... */}
</View>
```

### New Flow (Timeline-Based Animations)

```typescript
// party/[id].tsx (with timeline)
import { useTimeline } from '@/providers/TimelineProvider';
import Display from '@/components/Display';

export default function PartyScreen() {
  const { controller } = useTimeline();
  const { lastLightEvent } = usePartyWebSocket(partyWSURL, id, userId);
  const [isUserPlaying, setIsUserPlaying] = useState(true);

  // Handle incoming WebSocket events (always processed, even when muted)
  useEffect(() => {
    if (!lastLightEvent) return;

    if (lastLightEvent.group === 'solid') {
      // Instant color change (backward compatible)
      // Auto-plays immediately, overrides any active effect
      // Display respects mute state (shows gray if muted)
      controller.loadInstructions({
        id: `solid-${lastLightEvent.name}`,
        sequence: [
          { color: lastLightEvent.name, duration: Infinity, isTransition: false }
        ],
        loop: false
      });
    }
    else if (lastLightEvent.name === 'twinkle') {
      // Load twinkle effect (overrides solid color if active)
      controller.loadInstructions(twinkleInstructions);
    }
  }, [lastLightEvent]);

  // User play/pause button
  const togglePlayPause = () => {
    if (isUserPlaying) {
      controller.mute(); // Show gray, EventLoop keeps running
    } else {
      controller.unmute(); // Resume showing current timeline state
    }
    setIsUserPlaying(!isUserPlaying);
  };

  return (
    <Display>
      <Pressable onPress={togglePlayPause}>
        <FontAwesome6
          name={isUserPlaying ? 'pause' : 'play'}
          size={55}
          color="white"
        />
      </Pressable>
      {/* Other UI elements */}
    </Display>
  );
}
```

**Key behavior**:

- Every `loadInstructions()` call immediately overrides what's playing—no need to manually stop first
- Instructions are processed even when user has muted display
- User mute state persists across instruction changes (if muted, stays muted)
- Unmuting shows the **current** timeline state (catches up to latest instruction)

**Twinkle Effect Definition** (bundled in app or fetched from server):

```typescript
// effects/twinkle.ts
export const twinkleInstructions: Instructions = {
  id: 'twinkle',
  sequence: [
    {
      id: 'dark-wait',
      color: 'black',
      duration: { min: 1000, max: 5000 },
      isTransition: false,
    },
    {
      id: 'fade-to-white',
      color: 'white',
      duration: { min: 1000, max: 3000 },
      isTransition: true,
    },
    {
      id: 'fade-to-black',
      color: 'black',
      duration: { min: 1000, max: 3000 },
      isTransition: true,
    },
  ],
  loop: true,
};
```

---

## User Mute vs System Pause

The architecture distinguishes between **user-level mute** and **system-level pause**:

### User Mute (Primary Use Case)

**Scenario**: User wants to pause their display mid-event while server continues sending instructions.

**Behavior**:

- `controller.mute()` → Display shows gray
- EventLoop continues running (ticks through blocks normally)
- New instructions from server are processed immediately (override current effect)
- `controller.unmute()` → Display shows **current timeline state** (catches up to latest)

**Why**: Live event lighting requires users to "catch up" to the current state, not resume from where they paused. Similar to unmuting a livestream.

**Example Flow**:

```
Time 0s:   User joins party, twinkle effect playing
Time 5s:   User presses pause → controller.mute()
           → Display shows gray
           → EventLoop continues twinkle animation in background
Time 10s:  Operator sends "solid red" instruction
           → controller.loadInstructions(solidRed)
           → EventLoop switches to red block
           → Display still shows gray (muted)
Time 15s:  User presses play → controller.unmute()
           → Display immediately shows red (latest instruction)
           → User is now in sync with live event
```

**Key Properties**:

- Mute state persists across instruction changes
- Zero "instruction queue" management needed
- Simple mental model: "hide display but stay in sync"

### System Pause (Advanced Use Case)

**Scenario**: Programmatic pause/resume (e.g., app goes to background, debugging, or implementing custom resume-from-pause-point behavior)

**Behavior**:

- `controller.pause()` → EventLoop stops ticking (RAF loop cancelled)
- Current block/progress preserved exactly
- New instructions arriving during pause are processed (override current state)
- `controller.play()` → EventLoop resumes from saved position

**Why**: For cases where you need to freeze the timeline at a specific moment. Not typical for live events, but useful for:

- App lifecycle management (pause when backgrounded)
- Debugging/development
- Advanced UX patterns requiring exact resume-from-pause-point

**Note**: If new instructions arrive while system-paused, they override the saved state. When you call `play()`, the new instructions will play from their beginning.

### Comparison Table

| Feature              | User Mute                  | System Pause                |
| -------------------- | -------------------------- | --------------------------- |
| **Display**          | Gray                       | Last color                  |
| **EventLoop**        | Running                    | Stopped                     |
| **New Instructions** | Processed immediately      | Processed on next play()    |
| **Resume Behavior**  | Show current state         | Resume from pause point     |
| **Use Case**         | User wants to hide display | App backgrounded, debugging |
| **API**              | `mute()` / `unmute()`      | `pause()` / `play()`        |

### Stop (Session End)

**Behavior**:

- `controller.stop()` → EventLoop cleared, display gray
- All state reset (blocks, progress, loops, mute)
- Use when session ends (user leaves party)

---

## Static Block Optimization

### Detection & Fast Path

**Problem**: One-shot solid colors (e.g., "turn red and stay red") don't need animation machinery, but creating an EventLoop with RAF overhead is wasteful.

**Solution**: EventLoop detects static blocks and skips the tick loop entirely.

**Static Block Definition**:

```typescript
{
  sequence: [{ color: 'red', duration: Infinity, isTransition: false }],
  loop: false
}
```

**Criteria for static optimization**:

- Single block in sequence
- `isTransition: false` (no fade)
- `duration: Infinity` (never expires)
- `loop: false` (not repeating)

**Result**: Zero RAF overhead—EventLoop sets state once, then goes idle.

### Implementation

```typescript
// In EventLoop.play()
play(): void {
  if (this.isPlaying || !this.currentSequence.length) return;

  this.isPlaying = true;

  // Detect static block (infinite duration, no transition, no loop)
  if (this.isStaticBlock()) {
    // Fast path: emit state once, no tick loop
    this.emitStateChange();
    return; // No RAF started
  }

  // Animated path: start tick loop
  this.lastTimestamp = performance.now();
  this.tick();
  this.emitStateChange();
}

private isStaticBlock(): boolean {
  // Only optimize single-block, non-looping, infinite-duration sequences
  if (this.currentSequence.length !== 1) return false;
  if (this.instructions?.loop) return false;

  const block = this.currentSequence[0];
  const duration = typeof block.duration === 'number' ? block.duration : Infinity;

  return (
    !block.isTransition &&
    duration === Infinity
  );
}
```

### Finite Duration Blocks

**Non-static finite blocks** (e.g., `{ color: 'red', duration: 5000, isTransition: false }`):

- **Do use RAF loop**: EventLoop ticks for 5000ms, then stops
- **Why not optimize?**: `setTimeout()` could work, but adds complexity (two timing mechanisms)
- **Performance impact**: Minimal—5 seconds of RAF ticks is negligible

**Behavior after finite block completes**:

- EventLoop pauses (stops ticking)
- Color stays at last block's color until new instructions loaded
- `state.isPlaying` becomes `false`

### Stop Behavior

```typescript
// In EventLoop.stop()
stop(): void {
  this.pause(); // Stop RAF loop if running
  this.currentBlockIndex = 0;
  this.elapsedInBlock = 0;
  this.loopCount = 0;
  this.emitStateChange();
}
```

**Result**: State resets to index 0, but Display still shows last color until new instructions loaded.

**Display clears color on stop**:

```typescript
// Stop behavior is handled by checking if currentBlock is null after stop()
// EventLoop.stop() should clear currentBlock to signal Display to reset
```

### Usage Examples

**Static solid color** (optimized, zero RAF):

```typescript
controller.loadInstructions({
  id: 'solid-red',
  sequence: [{ color: 'red', duration: Infinity, isTransition: false }],
  loop: false,
});
controller.play();
// EventLoop emits state once, no tick loop, stays red forever
```

**Finite static block** (uses RAF for duration):

```typescript
controller.loadInstructions({
  id: 'red-flash',
  sequence: [{ color: 'red', duration: 500, isTransition: false }],
  loop: false,
});
controller.play();
// EventLoop ticks for 500ms, then pauses
// Screen stays red until new instructions or stop() called
```

**Stop clears to default**:

```typescript
controller.stop();
// EventLoop clears sequence, currentBlock becomes null
// Display detects null currentBlock + stopped state, reverts to gray
```

### Performance Impact

| Scenario                | RAF Overhead             | Memory                      |
| ----------------------- | ------------------------ | --------------------------- |
| Static infinite block   | **Zero** (no RAF loop)   | 1 state object (~200 bytes) |
| Finite static block     | 500ms @ 60fps = 30 ticks | 1 state object              |
| Twinkle (infinite loop) | Continuous @ 60fps       | 3 block objects + state     |

**Key win**: Solid colors (most common operator action) have zero ongoing CPU cost.

---

## Performance Considerations

### 1. RAF Loop Efficiency

- **EventLoop runs on JS thread** (60 fps target)
- Each tick: ~16ms budget (1000ms / 60fps)
- Operations per tick:
  - Timestamp diff calculation: `~0.1ms`
  - Block duration check: `~0.1ms`
  - State update + listener notify: `~1-2ms`
  - **Total: ~2-3ms per tick** (well under budget)

**Optimization**: Only notify listeners when state **changes** (block index, playing status), not every tick.

```typescript
private emitStateChange(): void {
  const newState = this.getCurrentState();

  // Compare with previous state (omit for MVP, add if performance issues arise)
  // if (this.isStateDifferent(this.lastEmittedState, newState)) {
    this.onStateChange(newState);
  //   this.lastEmittedState = newState;
  // }
}
```

### 2. Reanimated Interpolation

- **Runs on UI thread** (native side, 60fps guaranteed)
- Color interpolation: `withTiming()` handles RGB interpolation natively
- No JS ↔ Native bridge overhead per frame

**Why Reanimated over `Animated` API**:

- Native driver: runs entirely on UI thread
- Better performance on Android (less jank)
- Smooth even when JS thread is busy (WebSocket events, state updates)

### 3. React Re-Render Optimization

**Problem**: `TimelineState` updates every RAF tick → Context consumers re-render 60 times/second

**Solution**: Only update Context when **relevant state changes**

```typescript
// In TimelineProvider
const [state, setState] = useState<TimelineState>(...);

useEffect(() => {
  const unsubscribe = controller.subscribe((newState) => {
    // Only update if block changed, playing status changed, or mute changed
    if (
      newState.currentBlockIndex !== state.currentBlockIndex ||
      newState.isPlaying !== state.isPlaying ||
      newState.isMuted !== state.isMuted
    ) {
      setState(newState);
    }
  });
  return unsubscribe;
}, [state.currentBlockIndex, state.isPlaying, state.isMuted]);
```

**Result**: React re-renders only when:

- Block index changes (every 1-5 seconds for twinkle)
- Playing status changes (play/pause/stop)
- Mute status changes (mute/unmute)
- **Not** on every RAF tick (60 fps)

**Display component**: Reanimated `useAnimatedStyle` doesn't trigger React re-renders—updates happen on UI thread.

**Muted Performance**: When muted, EventLoop still ticks but Display ignores updates (early return in useEffect). This has minimal CPU impact—EventLoop ticking is ~2-3ms per frame, and Display's useEffect doesn't execute Reanimated animations when muted.

---

## Edge Cases & Fallbacks

### 1. First Block with `isTransition: true`

**Problem**: No previous block to fade from

**Solution**: EventLoop detects stopped state and clears the current block. Display component checks for this and reverts to gray.

```typescript
// In Display component
useEffect(() => {
  // Handle stop state: revert to gray
  if (
    !state.isPlaying &&
    state.currentBlockIndex === 0 &&
    state.loopCount === 0 &&
    !state.currentBlock
  ) {
    colorValue.value = 'gray';
    return;
  }
  // ... rest of logic
}, [state.currentBlockIndex, state.currentBlock, state.isPlaying]);
```

**Note**: The stopped state is detected by: not playing + at index 0 + zero loops + no current block. This distinguishes it from "paused" state.

### 2. Loop Restart: Last Block → First Block Transition

**Scenario**: Last block has `isTransition: true`, loops back to first block

```typescript
sequence: [
  { color: 'white', duration: 2000, isTransition: false },
  { color: 'black', duration: 2000, isTransition: true }, // Should fade from white
];
// Loop restarts → first block is white again, should it fade from black?
```

**Solution**: EventLoop.getCurrentState() returns last block of sequence as `previousBlock` when loopCount > 0 and currentBlockIndex === 0.

This ensures smooth loop transitions—first block of new loop can fade from last block of previous loop.

### 3. Empty Sequence

**Problem**: `Instructions.sequence` is empty array

**Solution**: EventLoop.loadSequence() validates and warns, returns early without loading

```typescript
// Already handled in loadSequence() implementation above
if (!instructions.sequence || instructions.sequence.length === 0) {
  console.warn('[EventLoop] Empty sequence provided, ignoring');
  return;
}
```

### 4. Mid-Transition Interruption

**Scenario**: Twinkle is playing (fading to white), server sends new effect (solid red)

**Behavior**:

- `controller.loadInstructions(newEffect)` immediately stops current animation
- Calls `eventLoop.loadSequence()` which pauses active RAF loop
- New effect starts immediately via auto-play
- Reanimated's `withTiming()` is interrupted mid-fade, switches to new color

**Result**: New instructions always override active animations—no queuing, no waiting for current effect to finish

**Implementation**:

```typescript
// In EventLoop.loadSequence()
loadSequence(instructions: Instructions): void {
  if (this.isPlaying) {
    this.pause(); // Cancel current RAF loop
  }
  // ... load new sequence
}

// In Controller.loadInstructions()
loadInstructions(instructions: Instructions): void {
  this.eventLoop.loadSequence(instructions); // Stops current
  this.play(); // Start new immediately
}
```

**Visual result**: Screen may "jump" colors if interrupted mid-fade (operator sees immediate response to new command)

### 5. Stop Clears to Default

**Behavior**: `controller.stop()` clears EventLoop state including currentSequence, Display reverts to default color ('gray')

**Why**: Provides clear visual feedback that playback stopped (not just paused at current color)

**Implementation**:

- EventLoop.stop() clears `currentSequence` and `instructions` (makes `currentBlock` null)
- Display detects null `currentBlock` with stopped state and sets `colorValue = 'gray'`

**Alternative considered**: Keep last color on stop (rejected—ambiguous whether stopped or still active)

### 6. User Mute While Timeline Runs

**Scenario**: User mutes display, EventLoop continues, new instructions arrive, user unmutes

**Example**:

```
1. Twinkle playing (black → white loop)
2. User mutes → Display shows gray
3. EventLoop continues twinkle animation (background)
4. Operator sends "solid blue" → EventLoop switches to blue block
5. User unmutes → Display shows blue immediately (latest state)
```

**Result**: User "catches up" to live state when unmuting, doesn't resume from pause point.

**Why this works**: EventLoop never stopped, so current state reflects latest instruction. No need to track "what instruction arrived while muted."

**Edge case**: If no new instructions arrive while muted, user sees whatever the timeline is currently doing (e.g., mid-twinkle fade).

### 7. Zero Duration Blocks

**Problem**: `{ color: 'red', duration: 0, isTransition: false }`

**Behavior**: Block completes instantly, moves to next block same frame

**Use case**: "Snap to color, then immediately start fading"

```typescript
sequence: [
  { color: 'black', duration: 0, isTransition: false }, // Instant black
  { color: 'white', duration: 2000, isTransition: true }, // Fade to white over 2s
];
```

This is valid and works as expected.

---

## Testing Strategy

### Unit Tests

**EventLoop**:

- Block advancement timing
- Random duration resolution (seed Math.random for determinism)
- Loop count tracking
- Finite vs infinite loops
- State emission on block change

**Controller**:

- Load instructions → EventLoop receives correct data
- Play/pause/stop → EventLoop state reflects correctly
- Mute/unmute → isMuted flag updates correctly
- Subscriber notifications (including mute state changes)
- Mute persists across loadInstructions() calls

**Mock Time**: Use `jest.useFakeTimers()` to control `performance.now()` and `requestAnimationFrame`

### Integration Tests

**Display Component**:

- Instant color changes reflect immediately
- Transitions trigger `withTiming()` with correct duration
- Fallback to default color when no instructions loaded
- Muted state shows gray regardless of timeline state
- Unmuting shows current color immediately

**Timeline Provider**:

- Context updates trigger re-renders in consumers
- Subscription cleanup on unmount
- Mute state changes propagate to consumers

### Manual Testing (Essential)

**Twinkle Effect**:

1. Load twinkle instructions
2. Press play
3. Verify:
   - Screen starts black
   - Random wait (1-5s) before first fade
   - Smooth fade to white (1-3s)
   - Smooth fade back to black (1-3s)
   - Loop repeats with different timings each iteration

**Mute Behavior**:

1. Start twinkle effect
2. Press pause (mute) → gray screen
3. Wait 5 seconds (EventLoop still running)
4. Send "solid red" instruction from operator
5. Press play (unmute) → screen shows red immediately
6. Verify no twinkle animation (new instruction overrode it)

**Edge Cases**:

- Play → Pause mid-fade → Play again (should resume smoothly)
- Stop mid-loop → State resets to beginning
- Load new effect mid-twinkle → Instant switch (no crash)
- Mute → Load new effect → Unmute (should show new effect, not old)

---

## Future Extensions (Post-MVP)

### Multi-Track Support

Add `tracks: Track[]` to Instructions, EventLoop manages multiple TrackState objects, Display blends track outputs (e.g., overlay opacity layer on background color layer).

### Easing Functions

Extend `Block` with `easing?: 'linear' | 'easeIn' | 'easeOut' | 'easeInOut'`, pass to Reanimated's `withTiming()`.

### Advanced Transitions

Add transition types beyond fade: `'pulse'`, `'flash'`, `'strobe'`.

```typescript
interface Block {
  transition?: {
    type: 'fade' | 'pulse' | 'flash';
    duration: number | RandomRange;
    easing?: EasingFunction;
  };
}
```

### Visual Timeline Editor (Operator Dashboard)

Drag-and-drop interface to create custom effects:

- Timeline scrubber (seek to specific time)
- Block duration adjustment
- Color picker for each block
- Export to JSON → send to clients via WebSocket

### Server-Sent Custom Effects

Instead of bundled effects, operator defines effect on dashboard, server broadcasts Instructions JSON to all clients.

```typescript
// Server sends via WebSocket
{
  type: 'LOAD_EFFECT',
  payload: {
    id: 'custom-operator-effect',
    sequence: [...],
    loop: true
  }
}

// Client receives and loads
socket.on('message', (data) => {
  if (data.type === 'LOAD_EFFECT') {
    controller.loadInstructions(data.payload);
    controller.play();
  }
});
```

### Color Interpolation Modes

Currently: RGB interpolation (Reanimated default)  
Future: HSL interpolation for smoother hue transitions (requires custom interpolation worklet)

---

## Migration Path from Current System

### Phase 1: Parallel Systems (Backward Compatible)

Keep existing solid color logic, add timeline system alongside:

```typescript
if (lastLightEvent.group === 'solid') {
  // OLD: Instant color (no timeline)
  setBackdrop(lastLightEvent.name);
} else if (lastLightEvent.name === 'twinkle') {
  // NEW: Timeline system
  controller.loadInstructions(twinkleInstructions);
  // Auto-plays immediately
}
```

### Phase 2: Migrate Solid Colors to Timeline

Convert solid colors to single-block instructions:

```typescript
if (lastLightEvent.group === 'solid') {
  controller.loadInstructions({
    id: `solid-${lastLightEvent.name}`,
    sequence: [{ color: lastLightEvent.name, duration: Infinity, isTransition: false }],
    loop: false,
  });
  // Auto-plays immediately
}
```

### Phase 3: Deprecate Old System

All effects use timeline system, remove `backdrop` state logic entirely.

---

## File Structure

```
apps/mobile/src/
├── timeline/
│   ├── Controller.ts           # Controller class
│   ├── EventLoop.ts            # EventLoop class
│   ├── types.ts                # Block, Instructions, TimelineState interfaces
│   └── effects/
│       ├── twinkle.ts          # Bundled twinkle effect definition
│       ├── pulse.ts            # Future effect
│       └── index.ts            # Export all effects
├── providers/
│   └── TimelineProvider.tsx    # React Context + Provider
├── components/
│   └── Display.tsx             # Reanimated display component
└── app/
    └── party/[id].tsx          # Consumes timeline system
```

---

## Open Questions for Review

1. **Color interpolation quality**: Should we use custom HSL interpolation, or is Reanimated's default RGB sufficient? (Recommendation: RGB for MVP, HSL is a post-MVP enhancement)

2. **State update frequency**: Should EventLoop notify listeners every tick (60fps), or only on block changes? (Recommendation: every tick for accurate progress tracking, optimize later if performance issues arise)

3. **Effect library location**: Should effects be bundled in the app (`effects/twinkle.ts`), or fetched from server on demand? (Recommendation: bundled for MVP, server-sent for post-MVP operator customization)

4. **Fallback for first transition block**: Fade from current color (gray initially) or treat as instant? (Recommendation: fade from current color—creates smooth fade-in effect)

5. **Loop count semantics**: `loop: 1` means "play twice" (original + 1 repeat) or "play once"? (Recommendation: `loop: false` = play once, `loop: 1` = play twice total, `loop: true` = infinite)

6. **Finite static blocks after completion**: Should screen stay at last color (current approach), or revert to gray like `stop()`? (Recommendation: stay at last color—only explicit `stop()` reverts to gray)

---

## Success Metrics

### Performance

- ✅ EventLoop ticks < 5ms per frame (avg)
- ✅ No dropped frames during twinkle on iPhone 8 / mid-range Android
- ✅ Reanimated animations run at 60fps
- ✅ Static blocks have zero RAF overhead

### Functionality

- ✅ Twinkle loops infinitely with per-loop random timing
- ✅ Smooth fade transitions (no visible stepping)
- ✅ Instant color changes work (backward compatible)
- ✅ Play/pause/stop work as expected
- ✅ **New instructions immediately override active animations**
- ✅ **User mute persists across instruction changes**
- ✅ **Unmute shows current timeline state (catch-up behavior)**

### Code Quality

- ✅ EventLoop unit tests pass (block advancement, looping, random resolution)
- ✅ No memory leaks (RAF cleaned up, subscriptions removed)
- ✅ TypeScript strict mode (no `any`, no unchecked indexed access)

---

## Approval Checklist

Before starting implementation, confirm:

- [ ] Block structure is sufficient for twinkle + future effects
- [ ] Random duration resolution per-loop is acceptable (not load-time)
- [ ] Reanimated interpolation approach is correct
- [ ] React Context approach for state management is preferred
- [ ] Edge case handling (first block transition, loop restart) is acceptable
- [ ] File structure makes sense for mobile app conventions
- [ ] **Mute behavior acceptable (EventLoop runs, Display shows gray, catch-up on unmute)**

**Once approved, we can proceed with implementation in the following order**:

1. TypeScript interfaces (`timeline/types.ts`)
2. EventLoop class (`timeline/EventLoop.ts`)
3. Controller class with mute support (`timeline/Controller.ts`)
4. React Context provider (`providers/TimelineProvider.tsx`)
5. Display component with mute handling (`components/Display.tsx`)
6. Integration into party screen with mute toggle (`app/party/[id].tsx`)
7. Unit tests for EventLoop and Controller
8. Manual testing with twinkle effect and mute behavior
