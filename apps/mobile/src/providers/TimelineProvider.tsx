/**
 * TimelineProvider - React Context provider for Timeline Animation System
 *
 * This component creates a Controller instance and subscribes to its state updates,
 * exposing both the Controller instance and current TimelineState to all child components
 * via React Context.
 *
 * Usage:
 * ```tsx
 * // In root layout
 * <TimelineProvider>
 *   <App />
 * </TimelineProvider>
 *
 * // In any component
 * const { controller, state } = useTimeline();
 * controller.loadInstructions(twinkleEffect);
 * console.log(state.currentBlock);
 * ```
 *
 * Validates: Requirements 9.1, 9.2, 9.3, 9.4, 9.5, 9.6
 */

import { createContext, useContext, useMemo, useState, useEffect, type ReactNode } from 'react';
import { Controller } from '@/timeline/Controller';
import type { TimelineState } from '@/timeline/types';

/**
 * TimelineContextValue - Value provided by TimelineContext
 *
 * Contains:
 * - controller: The Controller instance for playback control
 * - state: The current TimelineState (reactive to changes)
 */
export interface TimelineContextValue {
  /** Controller instance for loading instructions and controlling playback */
  controller: Controller;

  /** Current timeline state (updates on block changes, mute, play/pause) */
  state: TimelineState;
}

/**
 * TimelineContext - React Context for sharing Controller and state
 *
 * Initialized to null and throws error if accessed outside TimelineProvider
 */
const TimelineContext = createContext<TimelineContextValue | null>(null);

/**
 * TimelineProvider - Context provider component
 *
 * This component:
 * 1. Creates a Controller instance using useMemo (singleton per mount)
 * 2. Subscribes to Controller state changes using useEffect
 * 3. Stores the latest TimelineState in React state
 * 4. Provides both Controller and state via Context
 * 5. Unsubscribes on unmount (cleanup)
 *
 * Validates: Requirements 9.1, 9.2, 9.3, 9.5
 *
 * @param children - Child components that can access timeline state
 */
export function TimelineProvider({ children }: { children: ReactNode }) {
  // Create Controller instance once (useMemo with empty deps prevents recreation on re-renders)
  // Validates: Requirement 9.1
  const controller = useMemo(() => new Controller(), []);

  // Initialize state with current Controller state
  // Validates: Requirement 9.2
  const [state, setState] = useState<TimelineState>(() => controller.getCurrentState());

  // Subscribe to Controller state changes
  // Validates: Requirements 9.2, 9.5
  useEffect(() => {
    // Subscribe: setState is called whenever Controller emits state changes
    const unsubscribe = controller.subscribe((newState) => {
      setState(newState);
    });

    // Cleanup: unsubscribe on unmount
    return unsubscribe;
  }, [controller]);

  // Memoize the context value to prevent unnecessary re-renders
  const value = useMemo(() => ({ controller, state }), [controller, state]);

  // Provide Controller instance and current state to all children
  // Validates: Requirement 9.3
  return <TimelineContext.Provider value={value}>{children}</TimelineContext.Provider>;
}

/**
 * useTimeline - Hook to access timeline controller and state
 *
 * This hook:
 * - Accesses the TimelineContext value
 * - Throws an error if used outside TimelineProvider
 * - Returns the controller and current state
 *
 * Usage:
 * ```tsx
 * const { controller, state } = useTimeline();
 *
 * // Load instructions
 * controller.loadInstructions(twinkleEffect);
 *
 * // Check state
 * if (state.isMuted) {
 *   console.log('Display is muted');
 * }
 * ```
 *
 * Validates: Requirement 9.4
 *
 * @returns TimelineContextValue containing controller and state
 * @throws Error if used outside TimelineProvider
 */
export function useTimeline(): TimelineContextValue {
  const context = useContext(TimelineContext);

  // Throw error if hook is used outside TimelineProvider
  if (!context) {
    throw new Error('useTimeline must be used within TimelineProvider');
  }

  return context;
}
