/**
 * Solid Color Effect Helper
 *
 * Generates Instructions for static single-color displays.
 * This is the most common effect type and benefits from static block optimization.
 *
 * **Validates: Requirements 7.5**
 */

import type { Instructions } from '../types';

/**
 * Creates Instructions for a solid color effect
 *
 * Generates a single infinite-duration non-transition block that triggers
 * static block optimization in EventLoop (zero RAF overhead).
 *
 * @param color - CSS color string (e.g., 'red', '#FF0000', 'rgb(255,0,0)')
 * @returns Instructions with single infinite block
 *
 * @example
 * ```typescript
 * // Create solid red
 * const redInstructions = createSolidColor('red');
 * controller.loadInstructions(redInstructions);
 *
 * // Create hex color
 * const blueInstructions = createSolidColor('#0000FF');
 * ```
 */
export function createSolidColor(color: string): Instructions {
  return {
    id: `solid-${color}`,
    sequence: [
      {
        color,
        duration: Infinity,
        isTransition: false,
      },
    ],
    loop: false,
  };
}
